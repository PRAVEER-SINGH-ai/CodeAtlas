const crypto = require("crypto");
const PlatformAccount = require("../models/PlatformAccount");
const { syncAccount } = require("../services/syncService");
const {
    getVerificationInstructions,
    verifyPlatformOwnership
} = require("../services/platformVerificationService");

const supportedPlatforms = [
    "codeforces",
    "leetcode",
    "codechef",
    "atcoder",
    "geeksforgeeks"
];

function makeProfileUrl(platform, handle) {
    const urls = {
        codeforces: "https://codeforces.com/profile/",
        leetcode: "https://leetcode.com/u/",
        codechef: "https://www.codechef.com/users/",
        atcoder: "https://atcoder.jp/users/",
        geeksforgeeks: "https://www.geeksforgeeks.org/user/"
    };

    return (urls[platform] || "") + encodeURIComponent(handle);
}

function safeAccount(account) {
    const projection = account.toObject ? account.toObject() : { ...account };
    delete projection.verificationCodeHash;
    delete projection.verificationExpiresAt;
    return projection;
}

exports.addAccount = async (req, res, next) => {
    try {
        const { platform, handle } = req.body;

        if (!platform || !handle) {
            return res.status(400).json({
                success: false,
                message: "Platform and handle are required"
            });
        }

        const normalizedPlatform = platform.toLowerCase().trim();
        const normalizedHandle = handle.trim();

        if (!supportedPlatforms.includes(normalizedPlatform)) {
            return res.status(400).json({
                success: false,
                message: "Unsupported platform"
            });
        }

        if (normalizedHandle.length < 2 || normalizedHandle.length > 100) {
            return res.status(400).json({
                success: false,
                message: "Handle must contain 2 to 100 characters"
            });
        }

        const account = await PlatformAccount.create({
            user: req.user._id,
            platform: normalizedPlatform,
            handle: normalizedHandle,
            profileUrl: makeProfileUrl(normalizedPlatform, normalizedHandle)
        });

        let latestAccount = account;
        let syncSucceeded = false;
        let syncError = null;

        try {
            const syncResult = await syncAccount(account._id, req.user._id);
            latestAccount = syncResult.account;
            syncSucceeded = true;
        } catch (err) {
            syncError = err.message || "Initial sync failed";
            latestAccount = await PlatformAccount.findById(account._id) || account;
        }

        res.status(201).json({
            success: true,
            message: syncSucceeded
                ? "Platform account added and synchronized."
                : `Platform account added, but initial sync failed: ${syncError}`,
            syncSucceeded,
            syncError,
            account: safeAccount(latestAccount)
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "This platform account is already connected"
            });
        }

        next(error);
    }
};

exports.getAccounts = async (req, res, next) => {
    try {
        const accounts = await PlatformAccount.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        res.status(200).json({
            success: true,
            count: accounts.length,
            accounts: accounts.map(safeAccount)
        });
    } catch (error) {
        next(error);
    }
};

exports.updateAccount = async (req, res, next) => {
    try {
        const { handle } = req.body;

        if (!handle || handle.trim().length < 2 || handle.trim().length > 100) {
            return res.status(400).json({
                success: false,
                message: "Provide a valid handle"
            });
        }

        const existing = await PlatformAccount.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!existing) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        existing.handle = handle.trim();
        existing.profileUrl = makeProfileUrl(existing.platform, existing.handle);
        existing.verificationStatus = "pending";
        existing.isVerified = false;
        existing.syncStatus = "never_synced";
        existing.lastSyncedAt = null;
        await existing.save();

        res.status(200).json({
            success: true,
            message: "Account updated",
            account: safeAccount(existing)
        });
    } catch (error) {
        next(error);
    }
};

exports.deleteAccount = async (req, res, next) => {
    try {
        const account = await PlatformAccount.findOneAndDelete({
            _id: req.params.id,
            user: req.user._id
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        res.status(200).json({
            success: true,
            message: "Platform account removed"
        });
    } catch (error) {
        next(error);
    }
};

exports.startVerification = async (req, res, next) => {
    try {
        const account = await PlatformAccount.findOne({
            _id: req.params.id,
            user: req.user._id
        });

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        if (account.isVerified) {
            return res.status(400).json({
                success: false,
                message: "This account is already verified."
            });
        }

        const code = `CODEATLAS-${crypto.randomBytes(5).toString("hex").toUpperCase()}`;

        account.verificationCodeHash = crypto
            .createHash("sha256")
            .update(code)
            .digest("hex");

        account.verificationExpiresAt = new Date(Date.now() + 30 * 60 * 1000);
        account.verificationStatus = "pending";

        await account.save();

        return res.status(200).json({
            success: true,
            message: "Verification code generated.",
            code,
            expiresAt: account.verificationExpiresAt,
            instructions: getVerificationInstructions(account.platform)
        });
    } catch (error) {
        next(error);
    }
};

exports.checkVerification = async (req, res, next) => {
    try {
        const account = await PlatformAccount.findOne({
            _id: req.params.id,
            user: req.user._id
        }).select("+verificationCodeHash");

        if (!account) {
            return res.status(404).json({
                success: false,
                message: "Account not found"
            });
        }

        if (account.isVerified) {
            return res.status(200).json({
                success: true,
                message: "Account is already verified.",
                account: safeAccount(account)
            });
        }

        const { code } = req.body;

        if (!code || !account.verificationCodeHash) {
            return res.status(400).json({
                success: false,
                message: "Generate a verification code first."
            });
        }

        if (
            !account.verificationExpiresAt ||
            account.verificationExpiresAt.getTime() < Date.now()
        ) {
            account.verificationCodeHash = null;
            account.verificationExpiresAt = null;
            await account.save();

            return res.status(400).json({
                success: false,
                message: "Verification code expired. Generate a new one."
            });
        }

        const suppliedHash = crypto
            .createHash("sha256")
            .update(String(code).trim())
            .digest("hex");

        const expected = Buffer.from(account.verificationCodeHash, "hex");
        const supplied = Buffer.from(suppliedHash, "hex");

        if (
            expected.length !== supplied.length ||
            !crypto.timingSafeEqual(expected, supplied)
        ) {
            return res.status(400).json({
                success: false,
                message: "Incorrect verification code."
            });
        }

        await verifyPlatformOwnership(account.platform, account.handle, code);

        account.isVerified = true;
        account.verificationStatus = "verified";
        account.verificationCodeHash = null;
        account.verificationExpiresAt = null;

        await account.save();

        return res.status(200).json({
            success: true,
            message: `${account.platform} account ownership verified successfully.`,
            account: safeAccount(account)
        });
    } catch (error) {
        next(error);
    }
};
