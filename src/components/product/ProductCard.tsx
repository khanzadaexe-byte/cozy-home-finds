import { Link } from "@tanstack/react-router";

type ProductCardProps = {
	title: string;
	slug: string;
	image?: string;
	priceLabel?: string;
	struckLabel?: string;
	labels?: string[];
	subtitle?: string | null;
showOrderButton?: boolean;
};

function badgeFor(labels: string[] | undefined, onSale: boolean) {
	if (onSale) return { text: "Sale", tone: "bg-blush text-white" };
	if (labels?.includes("best-sellers"))
		return { text: "Best Seller", tone: "bg-cocoa text-cream" };
	if (labels?.includes("new-arrivals"))
		return { text: "New", tone: "bg-white text-cocoa" };
	return null;
}

export function ProductCard({
	title,
	slug,
	image,
	priceLabel,
	struckLabel,
	labels,
	subtitle,
showOrderButton = true,
}: ProductCardProps) {
	const badge = badgeFor(labels, Boolean(struckLabel));
	return (
		<Link
			to="/products/$slug"
			params={{ slug }}
			className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white shadow-soft ring-1 ring-beige/60 transition duration-300 hover:-translate-y-1 hover:shadow-lift"
		>
			<div className="relative aspect-square overflow-hidden bg-blush-light/50">
				{image ? (
					<img
						src={image}
						alt={title}
						loading="lazy"
						className="h-full w-full object-cover transition duration-500"
					/>
				) : (
					<div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blush-light to-beige font-display text-lg text-cocoa/60">
						Cozy Home Finds
					</div>
				)}
				{badge ? (
					<span
						className={`absolute top-3 left-3 rounded-full px-3 py-1 text-[11px] font-semibold tracking-[0.12em] uppercase shadow-sm ${badge.tone}`}
					>
						{badge.text}
					</span>
				) : null}
			</div>
			<div className="flex flex-1 flex-col gap-1.5 p-4 sm:p-5">
				{subtitle ? (
					<span className="text-[11px] font-medium tracking-[0.16em] text-cocoa/50 uppercase">
						{subtitle}
					</span>
				) : null}
				<h3 className="line-clamp-2 min-h-[2.8em] font-display text-base leading-snug text-cocoa sm:text-lg">
					{title}
				</h3>
				{priceLabel ? (
					<p className="mt-auto flex items-baseline gap-2 pt-1">
						<span className="text-base font-semibold text-cocoa">
							{priceLabel}
						</span>
						{struckLabel ? (
							<s className="text-sm text-cocoa/45">{struckLabel}</s>
						) : null}
					</p>
				) : null}
                                            {showOrderButton ? (
                                                <span className="mt-2 inline-flex w-full items-center justify-center rounded-full border border-cocoa/20 py-2.5 text-xs font-semibold tracking-[0.14em] text-cocoa uppercase transition group-hover:border-cocoa group-hover:bg-cocoa group-hover:text-cream">
                                                    ORDER NOW
                                                </span>
                                            ) : null}
			</div>
		</Link>
	);
}
