import { subcategoryLabel } from "../../lib/brand";
import type { CollectionItem } from "../../whop.server";
import { ProductCard } from "./ProductCard";

export function ProductGrid({
	items,
	columns = "default",
showOrderButton = true,
}: {
	items: CollectionItem[];
	columns?: "default" | "wide";
showOrderButton?: boolean;
}) {
	return (
		<div
			className={`grid grid-cols-2 gap-3 sm:gap-6 ${
				columns === "wide" ? "md:grid-cols-3 xl:grid-cols-4" : "md:grid-cols-3 lg:grid-cols-4"
			}`}
		>
			{items.map((item) => (
				<ProductCard
					key={item.id}
					title={item.title}
					slug={item.slug}
					image={item.image ?? undefined}
					priceLabel={item.priceLabel ?? undefined}
					struckLabel={item.struckLabel ?? undefined}
					labels={item.labels}
					subtitle={subcategoryLabel(item.subcategory)}
                                        showOrderButton={showOrderButton}
				/>
			))}
		</div>
	);
}
