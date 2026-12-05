/**
 * Optional confirmation email after the PM Approval decision, sent with EmailJS (https://www.emailjs.com).
 *
 * Leave the values empty to only show a preview of the email on the Compliance Report page.
 * The public key is meant to be public. The RECIPIENT is not set here: set "To email" in the
 * EmailJS template, so this public page can only ever email that address. Setup: see README.
 */
const emailConfig = {
    serviceId: 'service_nmvfa3m',
    templateId: 'template_adn9h5m',
    publicKey: 'MGVDLhHWN-XQpO16J'
}
