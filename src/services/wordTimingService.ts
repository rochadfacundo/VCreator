import { readFile } from "node:fs/promises";
import path from "node:path";

import type { WordTiming } from "../models/story";

// ======================================
// SERVICIO DE METADATOS TEMPORALES
// ======================================

/**
 * Responsable de obtener y validar los intervalos
 * temporales de las palabras pronunciadas durante
 * la narración de una escena.
 *
 * Centraliza la lectura de los archivos .words.json
 * generados por Edge TTS, evitando duplicar la lógica
 * de validación entre los servicios de VideoCreator.
 */
export class WordTimingService {

  // ======================================
  // RESOLUCIÓN DE RUTAS
  // ======================================

  /**
   * Obtiene la ruta de los metadatos temporales
   * asociados a un archivo de audio.
   *
   * @param audioPath Ruta del archivo MP3.
   * @returns Ruta del archivo .words.json.
   */
  public getWordsPath(audioPath: string): string {

    const parsed = path.parse(audioPath);

    return path.join(
      parsed.dir,
      `${parsed.name}.words.json`
    );
  }

  // ======================================
  // LECTURA DE METADATOS
  // ======================================

  /**
   * Recupera los intervalos temporales de las palabras
   * pronunciadas en una narración.
   *
   * Los datos deserializados se validan antes de
   * incorporarse al flujo de procesamiento.
   *
   * @param audioPath Ruta del archivo MP3.
   * @returns Palabras con sus intervalos temporales.
   * @throws Error Si los metadatos no existen,
   * no pueden leerse o presentan una estructura inválida.
   */
  public async getWordTimings(
    audioPath: string
  ): Promise<WordTiming[]> {

    const wordsPath = this.getWordsPath(audioPath);

    const content = await readFile(
      wordsPath,
      "utf-8"
    );

    const words: unknown = JSON.parse(content);

    if (!this.isValid(words)) {
      throw new Error(
        `Invalid word timings: ${wordsPath}`
      );
    }

    return words;
  }

  // ======================================
  // VALIDACIÓN DE INTERVALOS
  // ======================================

  /**
   * Comprueba que los metadatos representen una
   * colección válida de palabras sincronizadas.
   *
   * Funciona como un type guard de TypeScript,
   * permitiendo identificar datos desconocidos
   * como una colección de WordTiming.
   *
   * @param words Datos que serán validados.
   * @returns True si los datos son válidos.
   */
  public isValid(
    words: unknown
  ): words is WordTiming[] {

    if (!Array.isArray(words) || words.length === 0) {
      return false;
    }

    let previousStartMs = -1;

    for (const word of words) {

      if (!this.isValidWord(word)) {
        return false;
      }

      // Los eventos deben conservar el orden
      // cronológico de la narración original.
      if (word.startMs < previousStartMs) {
        return false;
      }

      previousStartMs = word.startMs;
    }

    return true;
  }

  /**
   * Verifica la estructura y el intervalo temporal
   * correspondiente a una palabra individual.
   *
   * @param value Dato desconocido que será validado.
   * @returns True si representa un WordTiming válido.
   */
  private isValidWord(
    value: unknown
  ): value is WordTiming {

    if (
      typeof value !== "object" ||
      value === null
    ) {
      return false;
    }

    const word = value as Record<string, unknown>;

    const { text, startMs, endMs } = word;

    return (
      typeof text === "string" &&
      text.trim().length > 0 &&

      typeof startMs === "number" &&
      typeof endMs === "number" &&

      Number.isFinite(startMs) &&
      Number.isFinite(endMs) &&

      startMs >= 0 &&
      endMs > startMs
    );
  }
}