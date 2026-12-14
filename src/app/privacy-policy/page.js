import Link from "next/link";

export default function PrivacyPolicy() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-gray-800">
      <h1 className="text-3xl font-bold">Privacy Policy</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: 14 December 2026</p>

      <div className="mt-8 space-y-7 leading-7">
        <section>
          <h2 className="text-xl font-semibold">1. Information we collect</h2>
          <p className="mt-2">When you register or use the service, we may collect your name, email address, gender, password (stored as a protected hash), and the profile details you choose to provide. These may include date and place of birth, district, education, occupation, photo, family details, partner preferences, phone number and address. We also store account activity such as interests and messages needed to provide the service.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">2. How we use information</h2>
          <p className="mt-2">We use information to create and display profiles, help members find potential matches, provide messaging and premium features, maintain account security, respond to support requests, verify payments and meet applicable legal obligations. We do not sell member profile information.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">3. Profile visibility</h2>
          <p className="mt-2">Profiles, photos and the personal, family and preference details entered in a profile can be visible to people who visit or use the site. Contact details are intended to be shown only to viewers with premium access, where those details have been provided. Do not include sensitive information in public profile fields unless you are comfortable sharing it.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">4. Service providers and sharing</h2>
          <p className="mt-2">We may use service providers for website hosting, database operation, image storage and payment processing. They receive only information needed to provide their service and are expected to protect it. We may also disclose information where required by law or to address fraud, security or a member safety issue. We do not sell or rent personal data for advertising.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">5. Payments</h2>
          <p className="mt-2">Payment details are handled through the payment method or provider shown at checkout. We do not ask for or store your UPI PIN, card PIN, banking password or payment OTP. If you send a payment receipt for manual verification, share only the receipt details needed to identify the transaction and hide unrelated account information.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">6. Security, cookies and retention</h2>
          <p className="mt-2">We use measures such as hashed passwords and an HTTP-only session cookie. No internet service can guarantee absolute security. We retain account and profile information while needed to provide the service, handle support and meet legal obligations. You can contact us to request correction or deletion; some records may need to be retained where law requires it.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">7. Your choices and contact</h2>
          <p className="mt-2">You may request access to, correction of or deletion of your account information by contacting us. The service is intended for adults aged 18 or older; do not submit a minor’s information.</p>
          <p className="mt-2">Privacy requests: <a className="text-pink-700 underline" href="mailto:radhakrishnavadhuvar964@gmail.com">radhakrishnavadhuvar964@gmail.com</a> or <a className="text-pink-700 underline" href="tel:+919356882028">+91 93568 82028</a>.</p>
          <p className="mt-2">See also our <Link className="text-pink-700 underline" href="/terms">Terms &amp; Conditions</Link> and <Link className="text-pink-700 underline" href="/refund-policy">Refund &amp; Cancellation Policy</Link>.</p>
        </section>
      </div>
    </main>
  );
}
