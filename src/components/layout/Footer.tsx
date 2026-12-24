import { Link } from "@tanstack/react-router";
import { BRAND, CATEGORIES, NAV_LINKS, POLICY_LINKS, SOCIAL_LINKS } from "../../lib/brand";
import { NewsletterForm } from "../marketing/NewsletterForm";
import { SiteLink } from "../ui/SiteLink";

const PAYMENT_ICONS = [
	{ name: "visa", alt: "Visa" },
	{ name: "mastercard", alt: "Mastercard" },
	{ name: "amex", alt: "American Express" },
	{ name: "apple-pay", alt: "Apple Pay" },
	{ name: "google-pay", alt: "Google Pay" },
];

function SocialIcon({ label }: { label: string }) {
	const paths: Record<string, string> = {
		Instagram:
			"M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8Zm5.5-1.5h.01",
		Facebook: "M14 8h3V4h-3a4 4 0 0 0-4 4v2H8v4h2v7h4v-7h3l1-4h-4V8Z",
		TikTok: "M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.5 2.5 2.5 4.5 5 4.5",
		Pinterest:
			"M12 3a9 9 0 0 0-3.3 17.4c0-1 .1-2 .4-3l1.2-5s-.3-.7-.3-1.6c0-1.5.9-2.6 2-2.6.9 0 1.4.7 1.4 1.5 0 .9-.6 2.3-.9 3.6-.3 1.1.5 2 1.6 2 1.9 0 3.2-2.4 3.2-5.3 0-2.2-1.5-3.8-4.1-3.8a4.7 4.7 0 0 0-4.9 4.7",
	};
	return (
		<svg
			width="18"
			height="18"
			viewBox="0 0 24 24"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.8"
			strokeLinecap="round"
			strokeLinejoin="round"
			aria-hidden="true"
		>
			<path d={paths[label]} />
		</svg>
	);
}

export function Footer() {
	return (
		<footer className="mt-auto bg-cocoa text-cream">
			<div className="mx-auto max-w-7xl px-4 pt-14 pb-8 sm:px-6 lg:px-8">
				<div className="grid gap-10 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
					<div>
						<Link to="/" className="inline-block">
							<img
								src={BRAND.logo}
								alt={BRAND.name}
								width={96}
								height={96}
								className="size-24 rounded-3xl"
							/>
						</Link>
						<p className="mt-5 max-w-xs text-sm leading-relaxed text-cream/75">
							{BRAND.description}
						</p>
						<p className="mt-3 font-display text-lg text-blush">{BRAND.tagline}</p>
						<ul className="mt-5 flex gap-2">
							{SOCIAL_LINKS.map((link) => (
								<li key={link.label}>
									<a
										href={link.href}
										target="_blank"
										rel="noopener noreferrer"
										aria-label={link.label}
										className="flex size-10 items-center justify-center rounded-full bg-cream/10 text-cream transition hover:bg-blush hover:text-white"
									>
										<SocialIcon label={link.label} />
									</a>
								</li>
							))}
						</ul>
					</div>

					<div>
						<h2 className="font-display text-lg">Quick links</h2>
						<ul className="mt-4 space-y-2.5 text-sm text-cream/75">
							{NAV_LINKS.map((link) => (
								<li key={link.href}>
									<SiteLink href={link.href} className="transition hover:text-blush">
										{link.label}
									</SiteLink>
								</li>
							))}
						</ul>
					</div>

					<div>
						<h2 className="font-display text-lg">Customer care</h2>
						<ul className="mt-4 space-y-2.5 text-sm text-cream/75">
							<li>
								<Link to="/contact" className="transition hover:text-blush">
									Contact us
								</Link>
							</li>
							{POLICY_LINKS.map((link) => (
								<li key={link.href}>
									<SiteLink href={link.href} className="transition hover:text-blush">
										{link.label}
									</SiteLink>
								</li>
							))}
						</ul>
						<h2 className="mt-8 font-display text-lg">Shop by category</h2>
						<ul className="mt-4 space-y-2.5 text-sm text-cream/75">
							{CATEGORIES.map((category) => (
								<li key={category.slug}>
									<SiteLink
										href={`/collections/${category.slug}`}
										className="transition hover:text-blush"
									>
										{category.navLabel}
									</SiteLink>
								</li>
							))}
						</ul>
					</div>

					<div>
						<h2 className="font-display text-lg">Join the cozy club</h2>
						<p className="mt-4 mb-4 text-sm leading-relaxed text-cream/75">
							Get new arrivals, tidy-home tips and members-only offers in your inbox.
						</p>
						<NewsletterForm tone="dark" />
						<p className="mt-6 text-sm text-cream/75">
							Questions?{" "}
							<Link to="/contact" className="text-blush underline underline-offset-2">
								Reach us through the form
							</Link>
							.
						</p>
					</div>
				</div>

				<div className="mt-12 flex flex-col items-center justify-between gap-5 border-t border-cream/15 pt-6 md:flex-row">
					<p className="text-xs text-cream/60">
						© {new Date().getFullYear()} {BRAND.name}. All rights reserved.
					</p>
					<ul className="flex flex-wrap items-center justify-center gap-2" aria-label="Payment methods">
						{PAYMENT_ICONS.map((icon) => (
							<li key={icon.name}>
								<img
									src={`https://content.whop.com/payment_methods/${icon.name}/icons/card_light.svg`}
									alt={icon.alt}
									height={30}
									width={48}
									className="h-[30px] w-12"
								/>
							</li>
						))}
					</ul>
				</div>
			</div>
		</footer>
	);
}
