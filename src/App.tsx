import { useEffect, useMemo, useRef, useState } from "react";
import { VOCAB, shuffleArray, type VocabEntry } from "./data/vocab";
import "./App.css";

type Mode = "typing" | "mcq-def" | "mcq-word";
type Direction = "fr-en" | "en-fr" | "both";
type ResolvedDirection = "fr-en" | "en-fr";

type TypingResult =
	| { status: "idle" }
	| { status: "exact" }
	| { status: "synonym"; matched: string }
	| { status: "typo"; expected: string; distance: number }
	| { status: "wrong"; expected: string };

function pickRandomDirection(direction: Direction): ResolvedDirection {
	if (direction === "both") {
		return Math.random() < 0.5 ? "fr-en" : "en-fr";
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

function levenshtein(a: string, b: string): number {
	const dp = Array.from({ length: a.length + 1 }, (_, i) => [i]);
	for (let j = 1; j <= b.length; j++) dp[0][j] = j;

	for (let i = 1; i <= a.length; i++) {
		for (let j = 1; j <= b.length; j++) {
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			dp[i][j] = Math.min(
				dp[i - 1][j] + 1,
				dp[i][j - 1] + 1,
				dp[i - 1][j - 1] + cost,
			);
		}
	}
	return dp[a.length][b.length];
}

function maxTypoTolerance(target: string): number {
	if (target.length <= 2) return 0;
	if (target.length <= 4) return 1;
	return 2;
}

export function App() {
	const [mode, setMode] = useState<Mode>("typing");
	const [direction, setDirection] = useState<Direction>("en-fr");

	const [deck, setDeck] = useState<VocabEntry[]>(() => shuffleArray(VOCAB));
	const [position, setPosition] = useState(0);
	const [activeDir, setActiveDir] = useState<ResolvedDirection>("en-fr");

	const [score, setScore] = useState(0);
	const [attempts, setAttempts] = useState(0);
	const [answeredThisRound, setAnsweredThisRound] = useState(false);

	const [guess, setGuess] = useState("");
	const [typingResult, setTypingResult] = useState<TypingResult>({
		status: "idle",
	});
	const [selectedChoice, setSelectedChoice] = useState<string | null>(null);

	const autoAdvanceTimerRef = useRef<number | null>(null);

	const current: VocabEntry = deck[position % deck.length];

	const promptText = activeDir === "en-fr" ? current.en : current.fr[0];
	const promptLabel =
		activeDir === "en-fr" ? "Anglais → Français" : "Français → Anglais";

	function clearAutoAdvanceTimer() {
		if (autoAdvanceTimerRef.current !== null) {
			window.clearTimeout(autoAdvanceTimerRef.current);
			autoAdvanceTimerRef.current = null;
		}
	}

	useEffect(() => {
		return () => {
			if (autoAdvanceTimerRef.current !== null) {
				window.clearTimeout(autoAdvanceTimerRef.current);
				autoAdvanceTimerRef.current = null;
			}
		};
	}, []);

	// Onglet 2 : QCM définitions
	const defChoices = useMemo(() => {
		const distractors = shuffleArray(
			VOCAB.filter((item) => item.id !== current.id),
		).slice(0, 3);
		const pool = [current, ...distractors].map((item) =>
			activeDir === "en-fr" ? item.definitionFr : item.definitionEn,
		);
		return shuffleArray(pool);
	}, [current, activeDir]);

	const correctDefinition =
		activeDir === "en-fr" ? current.definitionFr : current.definitionEn;

	// Onglet 3 : QCM mots (1 bonne traduction + 3 distracteurs d'autres index)
	const wordQuiz = useMemo(() => {
		const correctWord = activeDir === "en-fr" ? current.fr[0] : current.en;
		const forbiddenNorm =
			activeDir === "en-fr"
				? new Set(current.fr.map(normalizeText))
				: new Set(
						[current.en, ...(current.acceptedEn ?? [])].map(normalizeText),
					);

		const candidates = VOCAB.filter((item) => {
			if (item.id === current.id) return false;
			const candLabel = activeDir === "en-fr" ? item.fr[0] : item.en;
			return !forbiddenNorm.has(normalizeText(candLabel));
		});

		const distractors = shuffleArray(candidates)
			.slice(0, 3)
			.map((item) => (activeDir === "en-fr" ? item.fr[0] : item.en));

		return {
			correctWord,
			choices: shuffleArray([correctWord, ...distractors]),
		};
	}, [current, activeDir]);

	function resetRound(
		nextPosition: number,
		nextDirection: Direction = direction,
	) {
		clearAutoAdvanceTimer();
		setPosition(nextPosition);
		setActiveDir(pickRandomDirection(nextDirection));
		setAnsweredThisRound(false);
		setGuess("");
		setTypingResult({ status: "idle" });
		setSelectedChoice(null);
	}

	function reshuffleDeck() {
		setDeck(shuffleArray(VOCAB));
		resetRound(0, direction);
	}

	function resetScore() {
		setScore(0);
		setAttempts(0);
	}

	function handleDirectionChange(nextDirection: Direction) {
		clearAutoAdvanceTimer();
		setDirection(nextDirection);
		setActiveDir(pickRandomDirection(nextDirection));
		setAnsweredThisRound(false);
		setGuess("");
		setTypingResult({ status: "idle" });
		setSelectedChoice(null);
	}

	function handleModeChange(nextMode: Mode) {
		clearAutoAdvanceTimer();
		setMode(nextMode);
		setAnsweredThisRound(false);
		setSelectedChoice(null);
		setTypingResult({ status: "idle" });
	}

	function recordResult(isCorrect: boolean) {
		if (answeredThisRound) return;
		setAnsweredThisRound(true);
		setAttempts((prev) => prev + 1);
		if (isCorrect) {
			setScore((prev) => prev + 1);
		}
	}

	function handleTypingSubmit(e: React.FormEvent) {
		e.preventDefault();
		const input = normalizeText(guess);
		if (!input) return;

		const primaryTargets = activeDir === "en-fr" ? current.fr : [current.en];
		const synonymTargets =
			activeDir === "en-fr" ? [] : (current.acceptedEn ?? []);

		const primaryNorm = primaryTargets.map(normalizeText);
		if (primaryNorm.includes(input)) {
			recordResult(true);
			setTypingResult({ status: "exact" });
			return;
		}

		const synonymNorm = synonymTargets.map(normalizeText);
		if (synonymNorm.includes(input)) {
			recordResult(true);
			setTypingResult({ status: "synonym", matched: guess.trim() });
			return;
		}

		const allTargets = [...primaryTargets, ...synonymTargets];
		let bestTarget = primaryTargets[0];
		let bestDist = Number.POSITIVE_INFINITY;

		for (const target of allTargets) {
			const dist = levenshtein(input, normalizeText(target));
			if (dist < bestDist) {
				bestDist = dist;
				bestTarget = target;
			}
		}

		if (bestDist <= maxTypoTolerance(normalizeText(bestTarget))) {
			recordResult(true);
			setTypingResult({
				status: "typo",
				expected: bestTarget,
				distance: bestDist,
			});
			return;
		}

		recordResult(false);
		setTypingResult({
			status: "wrong",
			expected: activeDir === "en-fr" ? current.fr.join(" / ") : current.en,
		});
	}

	function handleMcqChoice(choice: string, correctAnswer: string) {
		if (selectedChoice !== null) return;
		setSelectedChoice(choice);

		const isCorrect = choice === correctAnswer;
		recordResult(isCorrect);

		if (isCorrect) {
			clearAutoAdvanceTimer();
			const nextPos = position + 1;
			autoAdvanceTimerRef.current = window.setTimeout(() => {
				resetRound(nextPos);
			}, 450);
		}
	}

	return (
		<main className="app">
			<header className="header">
				<div>
					<h1>Vocab Trainer</h1>
					<p className="subtitle">Base locale EN ↔ FR ({VOCAB.length} mots)</p>
				</div>

				<div className="score-box">
					<span className="score-label">Score :</span>
					<strong>
						{score}/{attempts}
					</strong>
					<button type="button" onClick={resetScore}>
						Reset
					</button>
				</div>
			</header>

			<nav className="tabs" aria-label="Modes d'entraînement">
				<button
					type="button"
					className={mode === "typing" ? "tab active" : "tab"}
					onClick={() => handleModeChange("typing")}
				>
					Saisie
				</button>
				<button
					type="button"
					className={mode === "mcq-def" ? "tab active" : "tab"}
					onClick={() => handleModeChange("mcq-def")}
				>
					Définitions (QCM)
				</button>
				<button
					type="button"
					className={mode === "mcq-word" ? "tab active" : "tab"}
					onClick={() => handleModeChange("mcq-word")}
				>
					Traductions (QCM)
				</button>
			</nav>

			<div className="direction-bar">
				<label htmlFor="direction-select">Direction :</label>
				<select
					id="direction-select"
					value={direction}
					onChange={(e) => handleDirectionChange(e.target.value as Direction)}
				>
					<option value="en-fr">EN → FR</option>
					<option value="fr-en">FR → EN</option>
					<option value="both">Mixte (EN ↔ FR)</option>
				</select>
			</div>

			<section className="card">
				<div className="card-meta">
					<span>
						{(position % deck.length) + 1} / {deck.length} (#{current.id})
					</span>
					<span>{promptLabel}</span>
				</div>

				<h2 className="word">{promptText}</h2>

				{mode === "typing" && (
					<form onSubmit={handleTypingSubmit} className="typing-form">
						<input
							type="text"
							value={guess}
							onChange={(e) => {
								setGuess(e.target.value);
								if (typingResult.status !== "idle")
									setTypingResult({ status: "idle" });
							}}
							placeholder={
								activeDir === "en-fr"
									? "Tape la traduction en français..."
									: "Type the English translation..."
							}
						/>
						<button type="submit">Valider</button>

						{typingResult.status === "exact" && (
							<p className="feedback ok">Bien joué !</p>
						)}
						{typingResult.status === "synonym" && (
							<p className="feedback ok">
								Accepté (synonyme proche :{" "}
								<strong>{typingResult.matched}</strong>, mot cible :{" "}
								<strong>{current.en}</strong>)
							</p>
						)}
						{typingResult.status === "typo" && (
							<p className="feedback ok">
								Accepté avec {typingResult.distance} faute(s) de frappe (attendu
								: <strong>{typingResult.expected}</strong>)
							</p>
						)}
						{typingResult.status === "wrong" && (
							<p className="feedback ko">
								Pas tout à fait — attendu :{" "}
								<strong>{typingResult.expected}</strong>
							</p>
						)}
					</form>
				)}

				{mode === "mcq-def" && (
					<div className="mcq-list">
						{defChoices.map((choice) => {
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
									disabled={selectedChoice !== null}
									onClick={() => handleMcqChoice(choice, correctDefinition)}
								>
									{choice}
								</button>
							);
						})}
					</div>
				)}

				{mode === "mcq-word" && (
					<div className="mcq-list">
						{wordQuiz.choices.map((choice) => {
							const isPicked = selectedChoice === choice;
							const isCorrect = choice === wordQuiz.correctWord;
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
									disabled={selectedChoice !== null}
									onClick={() => handleMcqChoice(choice, wordQuiz.correctWord)}
								>
									{choice}
								</button>
							);
						})}
					</div>
				)}

				<div className="card-footer">
					<button type="button" onClick={reshuffleDeck}>
						Mélanger
					</button>
					<button type="button" onClick={() => resetRound(position + 1)}>
						Mot suivant →
					</button>
				</div>
			</section>
		</main>
	);
}

export default App;
