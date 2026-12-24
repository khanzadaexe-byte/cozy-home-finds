import { createFileRoute, Link } from "@tanstack/react-router";
import { page } from "@whop/cli/pages";
import { DeliveryBanner } from "../components/marketing/DeliveryBanner";
import { BRAND } from "../lib/brand";

export const Route = createFileRoute("/about")({
	staticData: page("pg_db15b7a497c8"),
	head: () => ({
		meta: [
			{ title: `About Us | ${BRAND.name}` },
			{
				name: "description",
				content:
					"Cozy Home Finds brings you carefully selected home décor, kitchen accessories and practical everyday essentials.",
			},
			{ property: "og:title", content: `About Us | ${BRAND.name}` },
			{ property: "og:image", content: BRAND.heroImage },
		],
	}),
	component: AboutPage,
});

const PARAGRAPHS = [
	"Welcome to Cozy Home Finds! We believe that a beautiful and organized home makes everyday life more comfortable and enjoyable.",
	"We are a dropshipping business dedicated to bringing you carefully selected home décor, kitchen accessories, and practical everyday essentials.",
	"Our goal is to make finding stylish, useful, and affordable products easy and convenient. We carefully curate products that help make your home more beautiful, tidy, and cozy.",
	"At Cozy Home Finds, we believe it's the little things that make a house feel like home.",
];

function AboutPage() {
	return (
		<div className="pb-20">
			<section className="relative overflow-hidden">
				<div className="mx-auto grid max-w-7xl items-center gap-10 px-4 pt-10 pb-14 sm:px-6 md:grid-cols-2 lg:px-8 lg:pt-16">
					<div>
						<p className="eyebrow">About us</p>
						<h1 className="mt-3 font-display text-4xl leading-[1.1] text-cocoa sm:text-5xl">
							The little things that make a house feel like home
						</h1>
						<div className="mt-8 space-y-5 text-base leading-relaxed text-cocoa/80 sm:text-lg">
							{PARAGRAPHS.map((text) => (
								<p key={text}>{text}</p>
							))}
							<p className="font-display text-2xl text-blush-deep">#Be Tidy And Cozy!</p>
						</div>
						<Link to="/collections/$label" params={{ label: "all" }} className="btn-primary mt-8">
							ORDER NOW
						</Link>
					</div>
					<div className="relative">
						<div className="absolute -top-6 -right-6 hidden size-40 rounded-full bg-blush-light md:block" />
						<img
							src={BRAND.heroImage}
							alt="A bright, cozy living room styled in cream, beige and blush"
							className="relative aspect-[4/5] w-full rounded-[2.5rem] object-cover shadow-lift"
						/>
						<div className="absolute -bottom-6 left-6 flex items-center gap-3 rounded-3xl bg-white p-3 pr-5 shadow-soft">
							<img src={BRAND.logo} alt="" className="size-14 rounded-2xl" />
							<div>
								<p className="font-display text-base text-cocoa">{BRAND.name}</p>
								<p className="text-xs text-cocoa/60">Curated with love</p>
							</div>
						</div>
					</div>
				</div>
			</section>

			<section className="mx-auto mt-10 grid max-w-7xl gap-5 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
				{[
					{
						title: "Beautiful",
						text: "Soft colors, warm textures and pretty details that make every room feel welcoming.",
					},
					{
						title: "Tidy",
						text: "Practical organizers and storage that give everything a place, so calm comes easy.",
					},
					{
						title: "Cozy",
						text: "Little comforts, from warm light to plush throws, for slow and happy days at home.",
					},
				].map((value) => (
					<div key={value.title} className="rounded-[2rem] bg-white p-7 shadow-soft ring-1 ring-beige/60">
						<p className="font-display text-2xl text-cocoa">{value.title}</p>
						<p className="mt-2 text-sm leading-relaxed text-cocoa/70">{value.text}</p>
					</div>
				))}
			</section>

			<div className="mt-16">
				<DeliveryBanner />
			</div>
		</div>
	);
}
