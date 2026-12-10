import { Worker } from "bullmq";
import { bullmqRedis } from "../config/redis.config.js";
import { resetPasswordTemplate, verifyEmailTemplate } from "../utils/templates.js";
import { sendEmail } from "../config/mail.config.js";
import logger, { logError } from "../config/logger.js";

const worker = new Worker(
    "email",
    async (job) => {

        // for register email verification 
        if (job.name === "send-verification-email") {
            const html = verifyEmailTemplate(job.data.verifyUrl);

            await sendEmail(
                job.data.email,
                "Verify Email Address",
                html,
            );

            logger.info(`Verification email sent to ${job.data.email} at ${new Date().toISOString()} with job ID: ${job.id}`);
        }


        // for reset password verification mail
        if (job.name === "send-reset-password-email") {
            const html = resetPasswordTemplate(job.data.resetPasswordLink);

            await sendEmail(
                job.data.email,
                "Reset Password",
                html
            );
            logger.info(`Reset password email sent to ${job.data.email} at ${new Date().toISOString()} with job ID: ${job.id}`);
        }
    },
    {
        connection: bullmqRedis,
        concurrency: 5, // Set the number of concurrent jobs the worker can process
    },
);

worker.on("ready", () => {
    logger.info(`Email worker is ready at ${new Date().toISOString()}`);
})

worker.on("completed", (job) => {
    logger.info(`Job ${job.id} completed at ${new Date().toISOString()}`);
});

worker.on("failed", (job, error) => {
    logError(`Job ${job?.id} failed at ${new Date().toISOString()}:`, error);
});

worker.on("error", (error) => {
    logError(`Worker error at ${new Date().toISOString()}:`, error);
})