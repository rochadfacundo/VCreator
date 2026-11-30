import path from "node:path";

import { SubtitleService } from "../src/services/subtitleService";
import { StoryConfigService } from "../src/services/storyConfigService";
import { AudioService } from "../src/services/audioService";

// ======================================
// PRUEBA DE GENERACIÓN DE SUBTÍTULOS
// ======================================

/**
 * Ejecuta una prueba de generación de subtítulos
 * utilizando los recursos reales de una historia.
 *
 * Permite seleccionar una historia y una escena
 * mediante argumentos de línea de comandos.
 *
 * Verifica la integración entre la configuración
 * de la historia, la duración del audio y los
 * metadatos temporales de cada palabra.
 *
 * @returns Promesa que finaliza al completar la prueba.
 * @throws Error Si la escena solicitada no existe
 * o alguno de sus recursos resulta inválido.
 */
async function main(): Promise<void> {

  // ======================================
  // PARÁMETROS DE EJECUCIÓN
  // ======================================

  // Utilizar una historia de prueba por defecto
  // cuando no se proporciona una ruta explícita.
  const storyPath =
    process.argv[2] ??
    "src/stories/the-wrong-bus-2.json";

  const sceneId = Number(
    process.argv[3] ?? 1
  );

  if (!Number.isInteger(sceneId) || sceneId <= 0) {
    throw new Error("Invalid scene ID");
  }

  // ======================================
  // INICIALIZACIÓN DE SERVICIOS
  // ======================================

  const subtitleService = new SubtitleService();

  const storyConfigService = new StoryConfigService();

  const audioService = new AudioService();

  // ======================================
  // RECUPERACIÓN DE LA ESCENA
  // ======================================

  const story =
    await storyConfigService.loadStory(storyPath);

  // Buscar por identificador y no por posición,
  // ya que los identificadores de las escenas
  // no necesariamente son consecutivos.
  const scene = story.scenes.find(
    scene => scene.id === sceneId
  );

  if (!scene) {
    throw new Error(
      `Scene ${sceneId} not found in story "${story.id}"`
    );
  }

  // ======================================
  // RECUPERACIÓN DE RECURSOS
  // ======================================

  const audioPath = path.join(
    "public",
    scene.audio
  );

  const durationInSeconds =
    await audioService.getDuration(audioPath);

  // ======================================
  // GENERACIÓN DE SUBTÍTULOS
  // ======================================

  const subtitles =
    await subtitleService.getSubtitles(
      audioPath,
      scene.text,
      durationInSeconds
    );

  // ======================================
  // PRESENTACIÓN DE RESULTADOS
  // ======================================

  console.log("\n==================================");
  console.log("SUBTITLE GENERATION TEST");
  console.log("==================================");

  console.log(`Story: ${story.title}`);
  console.log(`Scene: ${scene.id}`);
  console.log(`Audio: ${audioPath}`);
  console.log(`Duration: ${durationInSeconds}s`);

  console.log("\nORIGINAL TEXT:");
  console.log(scene.text);

  console.log("\nSUBTITLE BLOCKS:");

  console.table(
    subtitles.map((subtitle, index) => ({
      block: index + 1,
      text: subtitle.text,
      startMs: subtitle.startMs,
      endMs: subtitle.endMs,
      words: subtitle.words?.length ?? 0,
    }))
  );

  console.log("\nCOMPLETE SUBTITLES:");

  console.log(
    JSON.stringify(subtitles, null, 2)
  );

  console.log("\n==================================");
  console.log("TEST SUMMARY");
  console.log("==================================");

  console.log(`Total blocks: ${subtitles.length}`);

  console.log(
    `Total words: ${
      subtitles.reduce(
        (total, subtitle) =>
          total + (subtitle.words?.length ?? 0),
        0
      )
    }`
  );

  console.log("Test completed successfully!");
}

// ======================================
// PUNTO DE ENTRADA
// ======================================

/**
 * Ejecuta la prueba y comunica cualquier fallo
 * mediante un código de salida distinto de cero.
 */
main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});