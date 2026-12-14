import Link from "next/link";

export default function AboutUsPage() {
  return (
    <main className="mx-auto max-w-4xl px-4 py-12 text-gray-800">
      <p className="font-semibold uppercase tracking-wide text-pink-600">आमच्याबद्दल</p>
      <h1 className="mt-2 text-3xl font-bold">राधाकृष्ण मराठा पाटील वधूवर सूचक मंडळ</h1>
      <div className="mt-6 space-y-5 text-lg leading-8">
        <p>आमची वेबसाइट मराठा पाटील समाजातील विवाहइच्छुक प्रौढ व्यक्ती आणि त्यांच्या कुटुंबांना प्रोफाइल पाहण्यासाठी व संभाव्य जोडीदार शोधण्यासाठी मदत करते.</p>
        <p>सदस्य स्वतःची माहिती भरू शकतात, उपलब्ध प्रोफाइल पाहू शकतात आणि आवड व्यक्त करू शकतात. प्रोफाइलमधील माहिती सदस्यांनी दिलेली असते; कृपया कोणताही निर्णय घेण्यापूर्वी ती स्वतंत्रपणे पडताळा.</p>
        <p>प्रीमियम सदस्यत्वाची सध्याची किंमत ₹200 प्रति 12 महिने आहे. उपलब्ध संपर्क तपशील, संदेश आणि बायोडाटा सुविधा सदस्यत्वाच्या स्थितीनुसार दिल्या जातात. सदस्यत्व व पेमेंटबद्दल अधिक माहितीसाठी <Link className="text-pink-700 underline" href="/terms">Terms &amp; Conditions</Link> आणि <Link className="text-pink-700 underline" href="/refund-policy">Refund Policy</Link> पहा.</p>
        <p>नमुना/डेमो प्रोफाइल असल्यास ती स्पष्टपणे डेमो म्हणून चिन्हांकित असतात; ती वास्तविक सदस्यांची माहिती नाही.</p>
        <p>संपर्क: <a className="text-pink-700 underline" href="mailto:radhakrishnavadhuvar964@gmail.com">radhakrishnavadhuvar964@gmail.com</a> · <a className="text-pink-700 underline" href="tel:+919356882028">+91 93568 82028</a></p>
      </div>
    </main>
  );
}
