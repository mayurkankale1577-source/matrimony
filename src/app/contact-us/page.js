export default function ContactUs() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-gray-800">
      <div className="rounded-2xl bg-white p-6 shadow-sm sm:p-10">
        <p className="font-semibold uppercase tracking-wide text-pink-600">राधाकृष्ण मराठा पाटील वधूवर सूचक मंडळ</p>
        <h1 className="mt-2 text-3xl font-bold">Contact Us</h1>
        <p className="mt-4 leading-7 text-gray-600">
          Contact us for help with account registration, profile updates, membership, payment confirmation, or website support.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <section className="rounded-xl border p-5">
            <h2 className="font-semibold">Email support</h2>
            <p className="mt-2 text-sm text-gray-600">For account or payment questions:</p>
            <a className="mt-2 inline-block break-all font-medium text-pink-700 underline" href="mailto:radhakrishnavadhuvar964@gmail.com">
              radhakrishnavadhuvar964@gmail.com
            </a>
          </section>

          <section className="rounded-xl border p-5">
            <h2 className="font-semibold">Phone / WhatsApp</h2>
            <p className="mt-2 text-sm text-gray-600">Call or message us on WhatsApp:</p>
            <div className="mt-2 flex flex-wrap gap-4">
              <a className="font-medium text-pink-700 underline" href="tel:+919356882028">+91 93568 82028</a>
              <a className="font-medium text-pink-700 underline" href="https://wa.me/919356882028" target="_blank" rel="noopener noreferrer">WhatsApp</a>
            </div>
          </section>

          <section className="rounded-xl border p-5">
            <h2 className="font-semibold">मंडळाचा पत्ता</h2>
            <address className="mt-2 text-sm leading-6 text-gray-600 not-italic">
              राधाकृष्ण मराठा पाटील वधूवर सूचक मंडळ<br />
              शेगाव, जिल्हा बुलढाणा,<br />
              महाराष्ट्र, भारत
            </address>
          </section>
        </div>

        <section className="mt-8 rounded-xl bg-gray-50 p-5">
          <h2 className="font-semibold">Payment support</h2>
          <p className="mt-2 leading-7 text-gray-600">
            For payment confirmation, include your registered email, payment date, and transaction reference. Never share an OTP, UPI PIN, card PIN, or banking password.
          </p>
        </section>

        <p className="mt-8 text-sm text-gray-500">
          For service and membership details, see <a className="text-pink-700 underline" href="/about-us">About Us</a>. For payment terms, read our <a className="text-pink-700 underline" href="/refund-policy">Refund &amp; Cancellation Policy</a>.
        </p>
      </div>
    </main>
  );
}
