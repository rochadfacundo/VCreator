import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { mkdir } from "node:fs/promises";
import path from "node:path";

import type { NarratorConfig } from "../models/story";
import { DEFAULT_NARRATOR } from "../config/defaults";

const execFileAsync = promisify(execFile);

// ======================================
// SERVICIO DE SÍNTESIS DE VOZ
// ======================================

/**
 * Responsable de generar los recursos de narración
 * utilizados por las escenas de VideoCreator.
 *
 * Delega la comunicación con Edge TTS a un script
 * Python especializado, encargado de obtener el audio
 * y los metadatos temporales de cada palabra.
 *
 * Ambos recursos se generan durante una misma solicitud
 * al proveedor de síntesis de voz, evitando diferencias
 * entre generaciones independientes.
 */
export class TextToSpeechService {

  // ======================================
  // CONFIGURACIÓN DEL ENTORNO
  // ======================================

  /**
   * Intérprete Python perteneciente al entorno virtual
   * del proyecto, donde se encuentran instaladas las
   * dependencias necesarias para utilizar Edge TTS.
   */
  private readonly executable = path.resolve(
    ".venv/bin/python"
  );

  /**
   * Script responsable de generar el audio MP3
   * y los metadatos de sincronización por palabra.
   */
  private readonly scriptPath = path.resolve(
    "scripts/python/generate_audio.py"
  );

  /**
   * Inicializa el servicio con la configuración
   * correspondiente al narrador de la historia.
   *
   * @param config Configuración de voz, velocidad y tono.
   * Si se omite, utiliza los valores generales del sistema.
   */
  constructor(
    private readonly config: NarratorConfig = DEFAULT_NARRATOR
  ) {}

  // ======================================
  // GENERACIÓN DE RECURSOS
  // ======================================

  /**
   * Genera la narración de una escena y sus metadatos
   * de sincronización temporal.
   *
   * Los recursos generados son:
   *
   * - Archivo MP3 con la narración.
   * - Archivo .words.json con los intervalos temporales
   *   individuales de las palabras pronunciadas.
   *
   * @param text Texto original que será narrado.
   * @param outputPath Ruta de destino del archivo MP3.
   * @returns Promesa que finaliza cuando se generan
   * correctamente ambos recursos.
   * @throws Error Si los parámetros son inválidos o
   * falla la ejecución del generador Python.
   */
  public async generateAudio(
    text: string,
    outputPath: string
  ): Promise<void> {

    // ======================================
    // 1. VALIDACIÓN DE PARÁMETROS
    // ======================================

    if (!text.trim()) {
      throw new Error(
        "Narration text cannot be empty"
      );
    }

    if (path.extname(outputPath).toLowerCase() !== ".mp3") {
      throw new Error(
        "Output file must have an .mp3 extension"
      );
    }

    // ======================================
    // 2. PREPARACIÓN DE RUTAS
    // ======================================

    const absolutePath = path.resolve(outputPath);

    await mkdir(
      path.dirname(absolutePath),
      { recursive: true }
    );

    // ======================================
    // 3. EJECUCIÓN DEL GENERADOR
    // ======================================

    // execFile permite enviar los argumentos directamente
    // al intérprete sin construir un comando de shell.
    // Esto evita problemas con comillas y caracteres
    // especiales presentes en los textos narrados.
    const { stdout, stderr } = await execFileAsync(
      this.executable,
      [
        this.scriptPath,
        `--text=${text}`,
        `--voice=${this.config.voice}`,
        `--rate=${this.config.rate}`,
        `--pitch=${this.config.pitch}`,
        `--output=${absolutePath}`,
      ]
    );

    // ======================================
    // 4. REGISTRO DE RESULTADOS
    // ======================================

    if (stdout.trim()) {
      console.log(stdout.trim());
    }

    if (stderr.trim()) {
      console.warn(stderr.trim());
    }
  }
}