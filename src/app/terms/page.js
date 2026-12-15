import Link from "next/link";

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-gray-800">
      <h1 className="text-3xl font-bold">Terms &amp; Conditions</h1>
      <p className="mt-2 text-sm text-gray-500">Last updated: 15 December 2026</p>

      <div className="mt-8 space-y-7 leading-7">
        <section>
          <h2 className="text-xl font-semibold">1. About the service</h2>
          <p className="mt-2">RadhaKrishna Vadhuvar Suchak Mandal provides a matrimonial profile listing and matchmaking service for adults seeking a marriage partner. Members can create profiles, browse available profiles, express interest and, where available, communicate with other members. We introduce profiles; we do not arrange or guarantee a marriage.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">2. Eligibility and account information</h2>
          <p className="mt-2">You must be at least 18 years old and legally able to use this service. Provide accurate information that you are authorised to share, keep your login credentials private, and update your profile when details change. Do not create a profile for another person without their knowledge and permission.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">3. Profiles and member conduct</h2>
          <p className="mt-2">Members are responsible for the information, photographs and messages they submit. Do not impersonate another person, publish unlawful or misleading material, harass members, or misuse contact details. Please independently verify a prospective match and use appropriate care before sharing information or meeting someone.</p>
          <p className="mt-2">Members can choose public or private profile visibility. Private profiles are excluded from member searches and show only a limited preview until the profile owner accepts a contact request. Messaging and contact information remain subject to premium access controls. Members may decline requests and block other accounts; members must respect those choices and must not use another account to bypass a block.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">4. Demo content</h2>
          <p className="mt-2">Cards labelled “Demo” or “Sample” are fictional examples used to illustrate the service. They are not real members and must not be contacted or treated as actual marriage proposals. Real member profiles appear only when available.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">5. Premium membership and payment</h2>
          <p className="mt-2">The site currently displays a one-time premium fee of ₹200 for 12 months. Premium features may include access to available member contact details, messaging and biodata download/printing. Features depend on profile availability and account status. Membership is not automatically renewed. Access starts after payment is confirmed and may be suspended for a reversed, disputed or fraudulent payment.</p>
          <p className="mt-2">Current payment instructions and any applicable payment method are shown on the membership page. Keep your payment reference. Never share an OTP, UPI PIN, card PIN or banking password with the Mandal or another member.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">6. Availability and account action</h2>
          <p className="mt-2">You can permanently delete your account from Dashboard → Delete Account after confirming your password. Deletion removes your profile, photos, messages and related account activity and cannot be undone. Records that we are required to retain by law may be kept. We may update or temporarily suspend parts of the service for maintenance, safety or legal reasons, and restrict accounts that breach these terms or create risk for members.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold">7. Contact and related policies</h2>
          <p className="mt-2">For questions about these terms, accounts or membership, contact <a className="text-pink-700 underline" href="mailto:radhakrishnavadhuvar964@gmail.com">radhakrishnavadhuvar964@gmail.com</a> or call <a className="text-pink-700 underline" href="tel:+919356882028">+91 93568 82028</a>.</p>
          <p className="mt-2">Read our <Link className="text-pink-700 underline" href="/privacy-policy">Privacy Policy</Link> and <Link className="text-pink-700 underline" href="/refund-policy">Refund &amp; Cancellation Policy</Link>.</p>
        </section>
      </div>
    </main>
  );
}
