export interface VocabEntry {
	id: number;
	en: string;
	fr: string[];
	definitionFr: string;
	definitionEn: string;
}

export const VOCAB: VocabEntry[] = [
	{
		id: 1,
		en: "Straight",
		fr: ["droit", "tout droit"],
		definitionFr: "En ligne droite, sans tourner ni courber.",
		definitionEn: "In a line or direction without curves or bends.",
	},
	{
		id: 2,
		en: "Hide",
		fr: ["cacher", "se cacher", "masquer"],
		definitionFr: "Mettre hors de vue ou se dissimuler.",
		definitionEn: "Put or keep out of sight.",
	},
	{
		id: 3,
		en: "Seek",
		fr: ["chercher", "rechercher"],
		definitionFr: "Essayer de trouver ou d’obtenir quelque chose.",
		definitionEn: "Attempt to find or obtain.",
	},
	{
		id: 4,
		en: "Sigh",
		fr: ["soupir", "soupirer"],
		definitionFr:
			"Expulser l’air longuement par fatigue, lassitude ou soulagement.",
		definitionEn:
			"Emit a long, deep audible breath expressing sadness, relief, or tiredness.",
	},
	{
		id: 5,
		en: "Sight",
		fr: ["vue", "regard", "spectacle"],
		definitionFr: "Faculté de voir ou ce que l’on aperçoit.",
		definitionEn: "The faculty or power of seeing; something seen.",
	},
	{
		id: 6,
		en: "Whistle",
		fr: ["sifflet", "siffler"],
		definitionFr:
			"Produire un son aigu en soufflant ou objet qui produit ce son.",
		definitionEn:
			"Make a clear, high-pitched sound by forcing breath through a small hole.",
	},
	{
		id: 7,
		en: "Indeed",
		fr: ["en effet", "vraiment", "effectivement"],
		definitionFr:
			"Utilisé pour confirmer ou renforcer ce qui vient d’être dit.",
		definitionEn:
			"Used to emphasize a statement or response confirming something.",
	},
	{
		id: 8,
		en: "Red light",
		fr: ["feu rouge"],
		definitionFr: "Signal lumineux indiquant l’arrêt obligatoire sur la route.",
		definitionEn: "A traffic signal indicating that vehicles must stop.",
	},
	{
		id: 9,
		en: "U-turn",
		fr: ["demi-tour"],
		definitionFr:
			"Manœuvre consistant à faire demi-tour pour repartir en sens inverse.",
		definitionEn: "A U-shaped maneuver to reverse the direction of travel.",
	},
	{
		id: 10,
		en: "Sick",
		fr: ["malade", "patraque"],
		definitionFr: "Qui ne se sent pas bien physiquement ou qui a la nausée.",
		definitionEn: "Affected by physical or mental illness; feeling nauseous.",
	},
];

export function shuffleArray<T>(items: readonly T[]): T[] {
	const copy = [...items];
	for (let i = copy.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[copy[i], copy[j]] = [copy[j], copy[i]];
	}
	return copy;
}
