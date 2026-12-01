import path from "node:path";

import {
  DEFAULT_EMOTIONS,
} from "../src/config/emotions";

import {
  CharacterService,
} from "../src/services/characterService";

import {
  EmotionService,
} from "../src/services/emotionService";

import {
  TextToSpeechService,
} from "../src/services/textToSpeechService";

import {
  DEFAULT_NARRATOR,
} from "../src/config/defaults";

import type {
  Emotion,
} from "../src/models/emotion";

/**
 * Genera muestras de audio para evaluar las
 * configuraciones emocionales de un personaje.
 *
 * Permite indicar el personaje mediante un
 * argumento de línea de comandos.
 */
async function main(): Promise<void> {

  const characterService = new CharacterService();

  const emotionService = new EmotionService();

  const characterId =
    process.argv[2] ?? "kidTin";

  const baseVoice =
    characterId === "narrator"
      ? DEFAULT_NARRATOR
      : characterService.getCharacter(
          characterId
        ).voice;

  const outputDirectory = path.join(
    "public",
    "audio",
    "emotion-tests",
    characterId
  );

  // Utilizar el mismo texto en todas las muestras
  // para facilitar la comparación entre emociones.
  const sampleText =
    "I can't believe what happened yesterday. " +
    "Did you see that? " +
    "I don't know what to do now.";

  const emotions = Object.keys(
    DEFAULT_EMOTIONS
  ) as Emotion[];

  console.log("\n==================================");
  console.log(`CHARACTER: ${characterId}`);
  console.log("==================================");

  for (const emotion of emotions) {

    const voice = emotionService.applyEmotion(
      baseVoice,
      emotion
    );

    console.log(`\nEmotion: ${emotion}`);
    console.log(`Voice: ${voice.voice}`);
    console.log(`Rate: ${voice.rate}`);
    console.log(`Pitch: ${voice.pitch}`);

    const tts = new TextToSpeechService(
      voice
    );

    await tts.generateAudio(
      sampleText,
      path.join(
        outputDirectory,
        `${emotion}.mp3`
      )
    );
  }

  console.log("\n==================================");
  console.log("EMOTION TESTS COMPLETED");
  console.log("==================================");
  console.log(`Output: ${outputDirectory}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});