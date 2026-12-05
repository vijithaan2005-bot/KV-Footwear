import useDocumentTitle from '../hooks/useDocumentTitle';

const CONTENT = {
  privacy: { title: 'Privacy Policy', body: [
    ['Information we collect', 'We collect the details you give us when you register, place an order or contact us: name, email, phone number and delivery address.'],
    ['How we use it', 'Your information is used to process orders, provide support and improve our store. We do not sell your personal data.'],
    ['Payments', 'Online payments are handled by Razorpay. We never see or store your card details.'],
    ['Your choices', 'You may contact us at any time to update or delete your account information.'],
  ] },
  terms: { title: 'Terms & Conditions', body: [
    ['Orders', 'Placing an order is an offer to buy. We may cancel an order if stock is unavailable or payment fails; any payment taken is refunded.'],
    ['Pricing & stock', 'Prices are in INR and may change without notice. Stock is reserved when your order is placed.'],
    ['Cancellations', 'You can cancel an order from the Orders page until it has been processed.'],
    ['Contact', 'Questions about these terms? Reach us through the Contact page.'],
  ] },
};

export default function Legal({ kind }) {
  const { title, body } = CONTENT[kind];
  useDocumentTitle(title);
  return (
    <div className="section max-w-3xl py-14">
      <h1 className="mb-8 text-4xl font-bold"><span className="gold-text">{title}</span></h1>
      <p className="mb-6 text-sm text-beige/50">Sample policy text – replace with your own before going live.</p>
      <div className="space-y-6">{body.map(([h, t]) => <section key={h} className="glass rounded-2xl p-6"><h2 className="mb-2 text-xl font-semibold text-gold">{h}</h2><p className="text-beige/80">{t}</p></section>)}</div>
    </div>
  );
}
