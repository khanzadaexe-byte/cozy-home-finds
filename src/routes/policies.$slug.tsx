import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { page } from "@whop/cli/pages";
import { BRAND, POLICY_LINKS } from "../lib/brand";

type Policy = {
	title: string;
	summary: string;
	sections: { heading: string; paragraphs?: string[]; bullets?: string[] }[];
};

const POLICIES: Record<string, Policy> = {
	"shipping-policy": {
		title: "Shipping & Delivery",
		summary: `${BRAND.delivery}. Here is everything you need to know about how your order reaches you.`,
		sections: [
			{
				heading: "Delivery times",
				paragraphs: [
					`Estimated delivery is 5–7 business days from the moment your order is confirmed. Business days are Monday to Friday, excluding public holidays.`,
					"Delivery estimates are not guarantees. Occasionally, high demand, carrier delays, severe weather or remote delivery locations can add extra time. If your order is going to take longer than expected, we'll let you know by email.",
				],
			},
			{
				heading: "How we fulfil orders",
				paragraphs: [
					"Cozy Home Finds works with trusted fulfilment partners who pack and ship our products directly to you. This means items in one order may sometimes arrive in separate packages, on slightly different days.",
				],
			},
			{
				heading: "Order processing",
				bullets: [
					"Orders are processed once payment is confirmed.",
					"You'll receive an order confirmation by email right after checkout.",
					"When your order ships, we'll email you tracking details where available.",
				],
			},
			{
				heading: "Shipping address",
				paragraphs: [
					"Please double-check your shipping address at checkout. If you notice a mistake, contact us as soon as possible. We'll do our best to update it, but we can't guarantee changes once an order has shipped.",
				],
			},
			{
				heading: "Lost or delayed parcels",
				paragraphs: [
					"If your order hasn't arrived within a few days of the estimated delivery window, reach us through the form on our Contact page. We'll work with the carrier to locate it or arrange a solution.",
				],
			},
		],
	},
	"refund-policy": {
		title: "Returns & Refunds",
		summary:
			"We want you to love your cozy finds. If something isn't right, we're here to help.",
		sections: [
			{
				heading: "30-day returns",
				paragraphs: [
					"You can request a return within 30 days of receiving your order. Items must be unused, in their original condition and packaging, with all parts included.",
				],
			},
			{
				heading: "Damaged, defective or wrong items",
				paragraphs: [
					"If your item arrives damaged, defective or isn't what you ordered, contact us within 7 days of delivery with your order email and a photo of the issue. We'll send a replacement or issue a full refund at no extra cost to you.",
				],
			},
			{
				heading: "How to start a return",
				bullets: [
					"Reach us through the form on our Contact page with your order email and the item(s) you'd like to return.",
					"We'll reply with return instructions. Please don't send items back without contacting us first, as returns are handled by our fulfilment partners.",
					"Once the return is received and inspected, we'll email you to confirm your refund.",
				],
			},
			{
				heading: "Refunds",
				paragraphs: [
					"Approved refunds go back to your original payment method. Depending on your bank, it can take 5–10 business days for the refund to appear on your statement.",
					"Unless the item was damaged, defective or incorrect, return shipping costs are the customer's responsibility.",
				],
			},
			{
				heading: "Non-returnable items",
				bullets: [
					"Items that have been used or washed, for hygiene reasons (for example, cleaning cloths).",
					"Items returned without contacting us first.",
					"Gift cards and promotional free gifts.",
				],
			},
			{
				heading: "Cancellations",
				paragraphs: [
					"Need to cancel? Contact us as soon as possible. Orders that haven't shipped yet can be cancelled for a full refund.",
				],
			},
		],
	},
	"privacy-policy": {
		title: "Privacy Policy",
		summary:
			"Your privacy matters to us. This policy explains what information we collect and how we use it.",
		sections: [
			{
				heading: "Information we collect",
				bullets: [
					"Contact details you give us, such as your name and email address.",
					"Order details, including your shipping address and the products you buy.",
					"Messages you send through our contact form.",
					"Basic browsing information, such as pages visited and device type, collected through cookies and similar technologies.",
				],
			},
			{
				heading: "How we use your information",
				bullets: [
					"To process, ship and support your orders.",
					"To reply to your questions and requests.",
					"To send our newsletter, only if you subscribe. You can unsubscribe at any time.",
					"To improve our store, products and shopping experience.",
				],
			},
			{
				heading: "Payments",
				paragraphs: [
					"Payments are processed securely by our payment provider, Whop. We do not store your full card details on our website.",
				],
			},
			{
				heading: "Sharing your information",
				paragraphs: [
					"We share only what's needed to run the store: with our payment provider, with our fulfilment and shipping partners to deliver your order, and with service providers that help us operate the website. We never sell your personal information.",
				],
			},
			{
				heading: "Cookies",
				paragraphs: [
					"We use cookies to keep your cart, remember your preferences and understand how our store is used. You can control cookies through your browser settings.",
				],
			},
			{
				heading: "Your rights",
				paragraphs: [
					"Depending on where you live, you may have the right to access, correct or delete your personal information. To make a request, reach us through the form on our Contact page.",
				],
			},
			{
				heading: "Updates",
				paragraphs: [
					"We may update this policy from time to time. The latest version will always be available on this page.",
				],
			},
		],
	},
	"terms-of-service": {
		title: "Terms of Service",
		summary: "Please read these terms carefully before using our website or placing an order.",
		sections: [
			{
				heading: "About these terms",
				paragraphs: [
					"By using the Cozy Home Finds website and placing an order, you agree to these terms. If you don't agree, please don't use the website.",
				],
			},
			{
				heading: "Our products",
				paragraphs: [
					"Cozy Home Finds is a dropshipping store. Our products are supplied and shipped by trusted fulfilment partners. We do our best to show products accurately, but colors and sizes may vary slightly from photos and screens.",
				],
			},
			{
				heading: "Prices and payment",
				paragraphs: [
					"Prices are shown at checkout before you pay, including any applicable taxes. We reserve the right to change prices at any time, but changes won't affect orders that have already been confirmed. Payments are processed securely by Whop.",
				],
			},
			{
				heading: "Orders",
				paragraphs: [
					"We may refuse or cancel an order if a product is unavailable, if there is a pricing error, or if we suspect fraud. If your order is cancelled after payment, you'll receive a full refund.",
				],
			},
			{
				heading: "Shipping and returns",
				paragraphs: [
					`${BRAND.delivery}. Our Shipping & Delivery and Returns & Refunds policies form part of these terms.`,
				],
			},
			{
				heading: "Use of the website",
				paragraphs: [
					"You agree not to misuse the website, attempt to access it in unauthorized ways, or copy its content without permission. All text, images and branding on this website belong to Cozy Home Finds or its licensors.",
				],
			},
			{
				heading: "Limitation of liability",
				paragraphs: [
					"To the fullest extent permitted by law, Cozy Home Finds is not liable for indirect or consequential losses arising from the use of our website or products. Nothing in these terms limits rights you have under consumer protection law.",
				],
			},
			{
				heading: "Changes",
				paragraphs: [
					"We may update these terms from time to time. The version on this page at the time of your order applies to that order.",
				],
			},
		],
	},
};

export const Route = createFileRoute("/policies/$slug")({
	staticData: page("pg_Pq7Lm2Xc9Rt4"),
	loader: ({ params }) => {
		const policy = POLICIES[params.slug];
		if (!policy) throw notFound();
		return { slug: params.slug, policy };
	},
	head: ({ loaderData }) => ({
		meta: [
			{
				title: loaderData
					? `${loaderData.policy.title} | ${BRAND.name}`
					: BRAND.name,
			},
		],
	}),
	component: PolicyPage,
});

function PolicyPage() {
	const { slug, policy } = Route.useLoaderData();
	return (
		<div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
			<div className="grid gap-10 lg:grid-cols-[220px_1fr]">
				<nav aria-label="Policies" className="lg:sticky lg:top-40 lg:self-start">
					<ul className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible">
						{POLICY_LINKS.map((link) => {
							const linkSlug = link.href.replace("/policies/", "");
							return (
								<li key={link.href} className="shrink-0">
									<Link
										to="/policies/$slug"
										params={{ slug: linkSlug }}
										className={`block rounded-full px-4 py-2 text-sm transition lg:rounded-2xl ${
											linkSlug === slug
												? "bg-cocoa text-cream"
												: "bg-white text-cocoa ring-1 ring-beige hover:bg-blush-light/60"
										}`}
									>
										{link.label}
									</Link>
								</li>
							);
						})}
					</ul>
				</nav>
				<article className="rounded-[2rem] bg-white p-6 shadow-soft ring-1 ring-beige/60 sm:p-10">
					<p className="eyebrow">Customer care</p>
					<h1 className="mt-2 font-display text-4xl text-cocoa">{policy.title}</h1>
					<p className="mt-4 text-lg leading-relaxed text-cocoa/75">{policy.summary}</p>
					<div className="prose-cozy mt-4">
						{policy.sections.map((section) => (
							<section key={section.heading}>
								<h2>{section.heading}</h2>
								{section.paragraphs?.map((text) => (
									<p key={text}>{text}</p>
								))}
								{section.bullets ? (
									<ul>
										{section.bullets.map((text) => (
											<li key={text}>{text}</li>
										))}
									</ul>
								) : null}
							</section>
						))}
						<h2>Questions?</h2>
						<p>
							Reach us through the form on our <Link to="/contact">Contact page</Link> and we'll reply by
							email.
						</p>
					</div>
				</article>
			</div>
		</div>
	);
}
