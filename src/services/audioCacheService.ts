import { createHash, randomUUID } from "node:crypto";

import {
  readFile,
  writeFile,
  stat,
  rename,
  rm,
} from "node:fs/promises";

import path from "node:path";

import type {
  NarratorConfig,
} from "../models/story";


import { WordTimingService } from "./wordTimingService";

// ======================================
// SERVICIO DE CACHÉ DE AUDIO
// ======================================

/**
 * Responsable de administrar la reutilización de los
 * recursos de narración generados por VideoCreator.
 *
 * Determina si una escena necesita regenerar su audio
 * mediante un hash que representa su configuración
 * de narración y la versión del sistema de generación.
 *
 * También verifica la integridad básica del archivo MP3
 * y de sus metadatos de sincronización por palabra.
 */
export class AudioCacheService {

  /**
   * Versión del sistema de generación de audio.
   *
   * La versión 2 incorpora los metadatos WordBoundary
   * y reemplaza la dependencia de los archivos SRT.
   *
   * Incrementar este valor invalida automáticamente
   * los recursos generados con versiones anteriores.
   */
  private readonly cacheVersion = 2;

  /**
   * Servicio responsable de la lectura y validación
   * de los metadatos temporales de las narraciones.
   *
   * Permite centralizar la validación de los archivos
   * .words.json y evitar la duplicación de lógica
   * entre los servicios de caché y subtítulos.
   */
  private readonly wordTimingService = new WordTimingService();


  // ======================================
  // GENERACIÓN DEL HASH
  // ======================================

  /**
   * Genera una huella digital de la configuración
   * utilizada para sintetizar una intervención verbal.
   *
   * Admite tanto narraciones tradicionales como
   * diálogos individuales de los personajes.
   *
   * Cualquier modificación del texto, voz, velocidad,
   * tono o versión del generador produce un nuevo hash.
   *
   * Las modificaciones visuales, musicales y temporales
   * no invalidan el audio, ya que no afectan su síntesis.
   *
   * @param content Contenido textual que será sintetizado.
   * @param voice Configuración de la voz.
   * @returns Hash SHA-256 de la configuración.
   */
  public generateHash(
    content: { text: string },
    voice: NarratorConfig
  ): string {

    const serializedContent = JSON.stringify({
      version: this.cacheVersion,
      provider: "edge-tts",
      boundary: "WordBoundary",
      text: content.text,
      voice: voice.voice,
      rate: voice.rate,
      pitch: voice.pitch,
    });

    return createHash("sha256")
      .update(serializedContent)
      .digest("hex");
  }

  // ======================================
  // RESOLUCIÓN DE RUTAS
  // ======================================

  /**
   * Obtiene la ruta del archivo de control del caché.
   *
   * @param audioPath Ruta del archivo MP3.
   * @returns Ruta del archivo .cache.json asociado.
   */
  private getCachePath(audioPath: string): string {

    const parsed = path.parse(audioPath);

    return path.join(
      parsed.dir,
      `${parsed.name}.cache.json`
    );
  }



  // ======================================
  // VALIDACIÓN DE METADATOS
  // ======================================

  // ======================================
  // VALIDACIÓN DE RECURSOS
  // ======================================

  // ======================================
  // VALIDACIÓN DE RECURSOS
  // ======================================

  /**
   * Verifica la disponibilidad y validez de los recursos
   * asociados a la narración de una escena.
   *
   * Comprueba que el archivo MP3 exista, sea un archivo
   * regular y contenga información.
   *
   * Delega la lectura y validación de los metadatos
   * temporales al servicio WordTimingService, manteniendo
   * separadas las responsabilidades de ambos servicios.
   *
   * Ante cualquier error de lectura o validación,
   * los recursos se consideran inválidos y deberán
   * regenerarse mediante el flujo de generación de audio.
   *
   * @param audioPath Ruta del archivo MP3 de la escena.
   * @returns Promesa que resuelve en true si los recursos
   * son válidos, o false si requieren regeneración.
   */
  private async validateResources(audioPath: string): Promise<boolean> {

    try {

      // Verificar la existencia y el contenido del audio.
      const audio = await stat(audioPath);

      if (!audio.isFile() || audio.size === 0) {
        return false;
      }

      // Delegar la lectura y validación de los intervalos
      // temporales al servicio especializado.
      await this.wordTimingService.getWordTimings(
        audioPath
      );

      return true;

    } catch {

      // Los errores de lectura o validación invalidan
      // los recursos e impiden su reutilización.
      return false;
    }
  }



  // ======================================
  // CONSULTA DEL CACHÉ
  // ======================================

  /**
   * Determina si los recursos existentes pueden
   * reutilizarse sin solicitar una nueva narración.
   *
   * Un caché solamente es válido cuando su versión
   * y hash coinciden con la configuración actual
   * y los recursos asociados superan las validaciones.
   *
   * Ante archivos inexistentes, corruptos o inválidos,
   * el sistema considera que debe regenerar la escena.
   *
   * @param audioPath Ruta del archivo MP3.
   * @param expectedHash Hash de la configuración actual.
   * @returns True si los recursos pueden reutilizarse.
   */
  public async isValid(
    audioPath: string,
    expectedHash: string
  ): Promise<boolean> {

    try {

      const content = await readFile(
        this.getCachePath(audioPath),
        "utf-8"
      );

      const cache = JSON.parse(content);

      if (
        cache.version !== this.cacheVersion ||
        cache.hash !== expectedHash
      ) {
        return false;
      }

      return await this.validateResources(audioPath);

    } catch {

      // Un error de lectura o deserialización invalida
      // el caché, permitiendo regenerar los recursos.
      return false;
    }
  }

  // ======================================
  // PERSISTENCIA DEL CACHÉ
  // ======================================

  /**
   * Registra una generación de audio completada
   * satisfactoriamente.
   *
   * El archivo de caché se publica únicamente después
   * de validar los recursos asociados.
   *
   * Se utiliza un archivo temporal para evitar que
   * una interrupción durante la escritura deje un
   * archivo de control parcialmente generado.
   *
   * @param audioPath Ruta del archivo MP3.
   * @param hash Hash de la configuración utilizada.
   * @returns Promesa que finaliza al guardar el caché.
   * @throws Error Si los recursos son inválidos o
   * no es posible persistir el archivo de control.
   */
  public async save(
    audioPath: string,
    hash: string
  ): Promise<void> {

    const validResources =
      await this.validateResources(audioPath);

    if (!validResources) {
      throw new Error(
        `Cannot cache invalid audio resources: ${audioPath}`
      );
    }

    const cachePath = this.getCachePath(audioPath);

    const temporaryPath =
      `${cachePath}.${randomUUID()}.tmp`;

    const cache = {
      version: this.cacheVersion,
      hash,
      generatedAt: new Date().toISOString(),
    };

    try {

      await writeFile(
        temporaryPath,
        JSON.stringify(cache, null, 2),
        "utf-8"
      );

      // El reemplazo se realiza dentro del mismo
      // sistema de archivos para publicar el caché
      // mediante una operación atómica.
      await rename(
        temporaryPath,
        cachePath
      );

    } finally {

      // Eliminar cualquier archivo temporal residual
      // tanto en operaciones exitosas como fallidas.
      await rm(
        temporaryPath,
        { force: true }
      );
    }
  }
}