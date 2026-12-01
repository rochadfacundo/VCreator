import { rm } from "node:fs/promises";
import path from "node:path";

import { TextToSpeechService } from "../src/services/textToSpeechService";
import { AudioCacheService } from "../src/services/audioCacheService";
import { StoryConfigService } from "../src/services/storyConfigService";

import type {
  NarratorConfig,
  Scene,
} from "../src/models/story";

// ======================================
// MODELOS INTERNOS
// ======================================

/**
 * Representa una unidad independiente de generación
 * de audio, independientemente de si corresponde
 * al narrador o a un personaje.
 */
interface AudioGenerationTask {

  /** Identificador de la escena correspondiente. */
  sceneId: number;

  /** Identificador del personaje que interviene. */
  speaker: string;

  /** Texto que será sintetizado. */
  text: string;

  /** Ruta relativa del recurso de audio. */
  audio: string;

  /** Configuración resuelta de la voz. */
  voice: NarratorConfig;

  /** Número de intervención dentro de la escena. */
  dialogueIndex?: number;
}

/**
 * Resultado del procesamiento de una unidad de audio.
 */
type AudioGenerationResult = "generated" | "cached";

// ======================================
// CONSTRUCCIÓN DE TAREAS
// ======================================

/**
 * Transforma las escenas de una historia en unidades
 * independientes de generación de audio.
 *
 * Las escenas tradicionales producen una única tarea,
 * mientras que las escenas con diálogos producen
 * una tarea por cada intervención verbal.
 *
 * @param scenes Escenas que serán procesadas.
 * @param narrator Configuración general del narrador.
 * @returns Colección ordenada de tareas de generación.
 */
function buildAudioTasks(
  scenes: Scene[],
  narrator: NarratorConfig
): AudioGenerationTask[] {

  return scenes.flatMap((scene) => {

    // ======================================
    // ESCENAS CON DIÁLOGOS
    // ======================================

    if (scene.dialogues !== undefined) {

      return scene.dialogues.map((dialogue, index) => ({
        sceneId: scene.id,
        speaker: dialogue.speaker,
        text: dialogue.text,
        audio: dialogue.audio,
        voice: dialogue.voice,
        dialogueIndex: index + 1,
      }));
    }

    // ======================================
    // NARRACIÓN TRADICIONAL
    // ======================================

    return [{
      sceneId: scene.id,
      speaker: "narrator",
      text: scene.text,
      audio: scene.audio,
      voice: narrator,
    }];
  });
}

// ======================================
// GENERACIÓN INDIVIDUAL DE AUDIO
// ======================================

/**
 * Procesa una unidad de generación de audio.
 *
 * Comprueba si sus recursos pueden reutilizarse
 * mediante el sistema de caché.
 *
 * Cuando la configuración cambia o los recursos
 * resultan inválidos, genera nuevamente el audio
 * y sus metadatos temporales.
 *
 * @param task Unidad de generación de audio.
 * @param cacheService Servicio de caché.
 * @returns Resultado del procesamiento.
 */
async function processAudioTask(
  task: AudioGenerationTask,
  cacheService: AudioCacheService
): Promise<AudioGenerationResult> {

  const audioPath = path.join(
    "public",
    task.audio
  );

  const label = task.dialogueIndex !== undefined
    ? `Scene ${task.sceneId} | Dialogue ${task.dialogueIndex} | ${task.speaker}`
    : `Scene ${task.sceneId} | ${task.speaker}`;

  // ======================================
  // VERIFICAR CACHÉ
  // ======================================

  const hash = cacheService.generateHash(
    task,
    task.voice
  );

  const isCached = await cacheService.isValid(
    audioPath,
    hash
  );

  if (isCached) {

    console.log(
      `[CACHE HIT] ${label}: reusing audio and subtitles`
    );

    return "cached";
  }

  console.log(
    `[CACHE MISS] ${label}: generating audio and subtitles`
  );

  // ======================================
  // INVALIDAR CACHÉ ANTERIOR
  // ======================================

  const parsed = path.parse(audioPath);

  const cachePath = path.join(
    parsed.dir,
    `${parsed.name}.cache.json`
  );

  await rm(cachePath, { force: true });

  // ======================================
  // GENERAR AUDIO Y METADATOS
  // ======================================

  const tts = new TextToSpeechService(
    task.voice
  );

  await tts.generateAudio(
    task.text,
    audioPath
  );

  // Registrar el caché únicamente después
  // de completar satisfactoriamente la generación.
  await cacheService.save(
    audioPath,
    hash
  );

  return "generated";
}

// ======================================
// PROCESAMIENTO PRINCIPAL
// ======================================

/**
 * Genera los recursos de audio correspondientes
 * a una historia completa o a una escena particular.
 *
 * Admite narraciones tradicionales y conversaciones
 * entre múltiples personajes.
 */
async function main(): Promise<void> {

  const storyPath =
    process.argv[2] ?? "src/stories/greetings.json";

  const sceneId = process.argv[3] !== undefined
    ? Number(process.argv[3])
    : undefined;

  const storyConfigService =
    new StoryConfigService();

  const cacheService =
    new AudioCacheService();

  const story =
    await storyConfigService.loadStory(storyPath);

  // ======================================
  // SELECCIONAR ESCENAS
  // ======================================

  const scenes = sceneId === undefined
    ? story.scenes
    : story.scenes.filter(
        scene => scene.id === sceneId
      );

  if (scenes.length === 0) {
    throw new Error(
      `Scene not found: ${sceneId}`
    );
  }

  // ======================================
  // CONSTRUIR TAREAS DE AUDIO
  // ======================================

  const tasks = buildAudioTasks(
    scenes,
    story.narrator
  );

  let generated = 0;
  let reused = 0;

  console.log(`Generating audios: ${story.title}`);
  console.log(`Total audio tasks: ${tasks.length}`);

  // ======================================
  // PROCESAR AUDIOS
  // ======================================

  // Las tareas se procesan secuencialmente
  // para evitar solicitudes simultáneas
  // innecesarias al proveedor de síntesis.
  for (const task of tasks) {

    const result = await processAudioTask(
      task,
      cacheService
    );

    if (result === "generated") {
      generated++;
    } else {
      reused++;
    }
  }

  // ======================================
  // RESUMEN DE GENERACIÓN
  // ======================================

  console.log("\n==================================");
  console.log("AUDIO GENERATION SUMMARY");
  console.log("==================================");

  console.log(`Total scenes: ${scenes.length}`);
  console.log(`Total audio tasks: ${tasks.length}`);
  console.log(`Generated: ${generated}`);
  console.log(`Reused from cache: ${reused}`);

  console.log("Audios ready!");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});