import { BRAND } from "../../lib/brand";
import { HeartIcon, ReturnIcon, ShieldIcon, TruckIcon } from "../ui/Icons";

const PERKS = [
	{
		icon: TruckIcon,
		title: "Fast delivery",
		text: BRAND.delivery,
	},
	{
		icon: ShieldIcon,
		title: "Secure checkout",
		text: "Encrypted payments with trusted methods",
	},
	{
		icon: ReturnIcon,
		title: "Easy returns",
		text: "30-day returns on eligible items",
	},
	{
		icon: HeartIcon,
		title: "Carefully curated",
		text: "Pretty, practical pieces picked with love",
	},
];

export function DeliveryBanner() {
	return (
		<section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
			<div className="grid grid-cols-2 gap-3 rounded-[2rem] bg-white p-4 shadow-soft ring-1 ring-beige/60 sm:gap-6 sm:p-8 lg:grid-cols-4">
				{PERKS.map(({ icon: Icon, title, text }) => (
					<div key={title} className="flex flex-col items-start gap-3 rounded-2xl p-2 sm:flex-row sm:items-center">
						<span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-blush-light text-cocoa">
							<Icon width={22} height={22} />
						</span>
						<div>
							<p className="font-display text-base text-cocoa">{title}</p>
							<p className="text-sm leading-snug text-cocoa/65">{text}</p>
						</div>
					</div>
				))}
			</div>
		</section>
	);
}
