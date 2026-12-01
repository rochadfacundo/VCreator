import path from "node:path";

import {
  CharacterService
} from "../src/services/characterService";

import {
  TextToSpeechService
} from "../src/services/textToSpeechService";

import {
  DEFAULT_NARRATOR
} from "../src/config/defaults";

/**
 * Genera muestras de voz independientes para
 * evaluar la identidad sonora de los personajes.
 *
 * Utiliza el mismo texto para todas las voces,
 * facilitando la comparación de pronunciación,
 * velocidad y tono.
 */
async function main(): Promise<void> {

  const characterService = new CharacterService();

  const outputDirectory = path.join(
    "public",
    "audio",
    "voice-tests"
  );

  const sampleText =
    "Hey! How are you today? " +
    "I have something incredible to tell you. " +
    "You won't believe what happened yesterday!";

  // ======================================
  // 1. GENERAR MUESTRA DEL NARRADOR
  // ======================================

  console.log("\nGenerating narrator voice...");

  const narratorTts = new TextToSpeechService(
    DEFAULT_NARRATOR
  );

  await narratorTts.generateAudio(
    sampleText,
    path.join(outputDirectory, "narrator.mp3")
  );

  // ======================================
  // 2. GENERAR MUESTRAS DE PERSONAJES
  // ======================================

  for (
    const characterId of
    characterService.getCharacterIds()
  ) {

    const character =
      characterService.getCharacter(characterId);

    console.log(
      `\nGenerating voice: ${character.name}`
    );

    const tts = new TextToSpeechService(
      character.voice
    );

    await tts.generateAudio(
      sampleText,
      path.join(
        outputDirectory,
        `${characterId}.mp3`
      )
    );
  }

  console.log("\n==================================");
  console.log("VOICE TESTS COMPLETED");
  console.log("==================================");
  console.log(`Output: ${outputDirectory}`);
}

main().catch((error) => {

  console.error(error);

  process.exitCode = 1;
});