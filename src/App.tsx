import { useState } from "react";
import { VOCAB, shuffleArray, type VocabEntry } from "./data/vocab";
import "./App.css";

type Mode = "typing" | "mcq";
type Direction = "fr-en" | "en-fr" | "both";

function pickDirection(direction: Direction, seed: number): "fr-en" | "en-fr" {
	if (direction === "both") {
		return seed % 2 === 0 ? "fr-en" : "en-fr";
	}
	return direction;
}

function normalizeText(value: string): string {
	return value
		.trim()
		.toLowerCase()
		.normalize("NFD")
		.replace(/\p{Diacritic}/gu, "");
}

export function App() {
	const [mode, setMode] = useState<Mode>("typing");
	const [direction, setDirection] = useState<Direction>("en-fr");
	const [index, setIndex] = useState(0);

	// Mode saisie
	const [guess, setGuess] = useState("");
	const [typingFeedback, setTypingFeedback] = useState<"idle" | "ok" | "ko">(
		"idle",
	);

	// Mode QCM
	const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

	const current: VocabEntry = VOCAB[index % VOCAB.length];
	const activeDir = pickDirection(direction, index);

	const promptText = activeDir === "en-fr" ? current.en : current.fr[0];
	const promptLabel =
		activeDir === "en-fr" ? "Anglais → Français" : "Français → Anglais";

	const choices = (() => {
		const distractors = shuffleArray(
			VOCAB.filter((item) => item.id !== current.id),
		).slice(0, 3);
		const pool = [current, ...distractors].map((item) =>
			activeDir === "en-fr" ? item.definitionFr : item.definitionEn,
		);
		return shuffleArray(pool);
	})();

	const correctDefinition =
		activeDir === "en-fr" ? current.definitionFr : current.definitionEn;

	function resetRound(nextIndex: number) {
		setIndex(nextIndex);
		setGuess("");
		setTypingFeedback("idle");
		setSelectedChoice(null);
	}

	function handleTypingSubmit(e: React.FormEvent) {
		e.preventDefault();
		const normalized = normalizeText(guess);
		const accepted =
			activeDir === "en-fr"
				? current.fr.map(normalizeText)
				: [normalizeText(current.en)];

		setTypingFeedback(accepted.includes(normalized) ? "ok" : "ko");
	}

	return (
		<main className="app">
			<header className="header">
				<h1>Vocab Trainer</h1>
				<p className="subtitle">Base locale EN ↔ FR ({VOCAB.length} mots)</p>
			</header>

			<nav className="tabs" aria-label="Modes d'entraînement">
				<button
					type="button"
					className={mode === "typing" ? "tab active" : "tab"}
					onClick={() => setMode("typing")}
				>
					Saisie
				</button>
				<button
					type="button"
					className={mode === "mcq" ? "tab active" : "tab"}
					onClick={() => setMode("mcq")}
				>
					Définitions (QCM)
				</button>
			</nav>

			<div className="direction-bar">
				<label htmlFor="direction-select">Direction :</label>
				<select
					id="direction-select"
					value={direction}
					onChange={(e) => {
						setDirection(e.target.value as Direction);
						resetRound(index);
					}}
				>
					<option value="en-fr">EN → FR</option>
					<option value="fr-en">FR → EN</option>
					<option value="both">Mixte (EN ↔ FR)</option>
				</select>
			</div>

			<section className="card">
				<div className="card-meta">
					<span>#{current.id}</span>
					<span>{promptLabel}</span>
				</div>

				<h2 className="word">{promptText}</h2>

				{mode === "typing" ? (
					<form onSubmit={handleTypingSubmit} className="typing-form">
						<input
							type="text"
							value={guess}
							onChange={(e) => {
								setGuess(e.target.value);
								if (typingFeedback !== "idle") setTypingFeedback("idle");
							}}
							placeholder={
								activeDir === "en-fr"
									? "Tape la traduction en français..."
									: "Type the English translation..."
							}
						/>
						<button type="submit">Valider</button>

						{typingFeedback === "ok" && (
							<p className="feedback ok">Bien joué !</p>
						)}
						{typingFeedback === "ko" && (
							<p className="feedback ko">
								Pas tout à fait — attendu :{" "}
								<strong>
									{activeDir === "en-fr" ? current.fr.join(" / ") : current.en}
								</strong>
							</p>
						)}
					</form>
				) : (
					<div className="mcq-list">
						{choices.map((choice) => {
							const isPicked = selectedChoice === choice;
							const isCorrect = choice === correctDefinition;
							let cls = "choice";
							if (selectedChoice !== null) {
								if (isCorrect) cls += " correct";
								else if (isPicked) cls += " wrong";
							}
							return (
								<button
									key={choice}
									type="button"
									className={cls}
									onClick={() => setSelectedChoice(choice)}
								>
									{choice}
								</button>
							);
						})}
					</div>
				)}

				<div className="card-footer">
					<button type="button" onClick={() => resetRound(index + 1)}>
						Mot suivant →
					</button>
				</div>
			</section>
		</main>
	);
}

export default App;
