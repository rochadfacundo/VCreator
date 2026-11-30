import type {
    Subtitle,
    WordTiming,
  } from "../models/story";
  
  import { WordTimingService } from "./wordTimingService";
  import { WordAlignmentService } from "./wordAlignmentService";
  
  // ======================================
  // SERVICIO DE GENERACIÓN DE SUBTÍTULOS
  // ======================================
  
  /**
   * Responsable de construir bloques de subtítulos
   * sincronizados con la narración de una escena.
   *
   * Utiliza los intervalos temporales proporcionados
   * por Edge TTS y recupera la representación textual
   * original mediante el servicio de alineación.
   *
   * Los bloques generados permiten implementar tanto
   * subtítulos clásicos como resaltado individual
   * y progresivo de palabras.
   */
  export class SubtitleService {
  
    // ======================================
    // DEPENDENCIAS
    // ======================================
  
    /**
     * Servicio encargado de recuperar y validar
     * los metadatos temporales de la narración.
     */
    private readonly wordTimingService =
      new WordTimingService();
  
    /**
     * Servicio encargado de recuperar la puntuación
     * y las mayúsculas originales de cada palabra.
     */
    private readonly wordAlignmentService =
      new WordAlignmentService();
  
    // ======================================
    // CONFIGURACIÓN DE AGRUPACIÓN
    // ======================================
  
    /**
     * Cantidad máxima de palabras que puede contener
     * un bloque de subtítulos.
     *
     * Limita la cantidad de información presentada
     * simultáneamente al espectador.
     */
    private readonly maxWordsPerBlock = 8;
  
    /**
     * Cantidad máxima de caracteres por bloque,
     * incluyendo espacios y signos de puntuación.
     *
     * Una palabra individual que supere este límite
     * se conserva completa para evitar fragmentarla.
     */
    private readonly maxCharactersPerBlock = 45;

    /**
     * Cantidad mínima deseada de palabras por bloque.
     *
     * Se utiliza como criterio de agrupación para evitar
     * que una palabra quede aislada al dividir una oración.
     *
     * No constituye una restricción absoluta, ya que
     * existen expresiones válidas de una sola palabra,
     * como saludos, respuestas o exclamaciones.
     */
    private readonly minWordsPerBlock = 2;
  
    // ======================================
    // GENERACIÓN DE SUBTÍTULOS
    // ======================================
  
    /**
     * Genera los bloques de subtítulos correspondientes
     * a la narración de una escena.
     *
     * Recupera los metadatos temporales, reconstruye
     * el texto original y agrupa las palabras según
     * los criterios de legibilidad establecidos.
     *
     * @param audioPath Ruta del archivo MP3.
     * @param text Texto original de la narración.
     * @param durationInSeconds Duración real del audio.
     * @returns Colección de bloques sincronizados.
     * @throws Error Si los metadatos son inválidos,
     * la alineación falla o la duración es incorrecta.
     */
    public async getSubtitles(
      audioPath: string,
      text: string,
      durationInSeconds: number
    ): Promise<Subtitle[]> {
  
      const durationMs = durationInSeconds * 1000;
  
      this.validateDuration(durationMs);
  
      // Recuperar los intervalos originales obtenidos
      // durante la generación de la narración.
      const timings =
        await this.wordTimingService.getWordTimings(
          audioPath
        );
  
      // Reconstruir el texto sin modificar los tiempos
      // de pronunciación proporcionados por Edge TTS.
      const alignedWords =
        this.wordAlignmentService.align(
          text,
          timings
        );
  
      this.validateTimingBounds(
        alignedWords,
        durationMs
      );
  
      const groups = this.groupWords(alignedWords);
  
      return this.buildSubtitles(
        groups,
        durationMs
      );
    }
  
    // ======================================
    // VALIDACIONES TEMPORALES
    // ======================================
  
    /**
     * Comprueba que la duración del audio sea válida.
     *
     * @param durationMs Duración expresada en milisegundos.
     * @throws Error Si la duración no es finita o positiva.
     */
    private validateDuration(
      durationMs: number
    ): void {
  
      if (
        !Number.isFinite(durationMs) ||
        durationMs <= 0
      ) {
        throw new Error(
          "Invalid audio duration"
        );
      }
    }
  
    /**
     * Verifica que los intervalos de pronunciación
     * se encuentren dentro de la duración del audio.
     *
     * Evita generar subtítulos correspondientes a
     * palabras ubicadas fuera de la escena.
     *
     * @param words Palabras previamente alineadas.
     * @param durationMs Duración real del audio.
     * @throws Error Si algún intervalo excede la duración.
     */
    private validateTimingBounds(
      words: WordTiming[],
      durationMs: number
    ): void {
  
      for (const word of words) {
  
        if (
          word.startMs >= durationMs ||
          word.endMs > durationMs
        ) {
          throw new Error(
            `Word timing exceeds audio duration: "${word.text}"`
          );
        }
      }
    }
  
    // ======================================
    // AGRUPACIÓN DE PALABRAS
    // ======================================
    /**
     * Distribuye las palabras de una narración en bloques
     * adecuados para su visualización como subtítulos.
     *
     * Identifica primero las unidades correspondientes
     * a oraciones completas y posteriormente divide
     * aquellas que exceden los límites de legibilidad.
     *
     * Este enfoque permite evaluar posibles puntos de
     * separación antes de construir los bloques finales.
     *
     * @param words Palabras previamente alineadas.
     * @returns Colección ordenada de grupos de palabras.
     */
    private groupWords(words: WordTiming[]): WordTiming[][] {
    
        const groups: WordTiming[][] = [];
    
        let sentence: WordTiming[] = [];
    
        for (const [index, word] of words.entries()) {
    
        sentence.push(word);
    
        const nextWord = words[index + 1];
    
        // Procesar la oración completa antes de decidir
        // si necesita dividirse en bloques más pequeños.
        if (this.endsSentence(word.text, nextWord?.text)) {
    
            groups.push(
            ...this.splitSentence(sentence)
            );
    
            sentence = [];
        }
        }
    
        // Procesar el contenido restante cuando el texto
        // no finaliza con un signo de puntuación.
        if (sentence.length > 0) {
    
        groups.push(
            ...this.splitSentence(sentence)
        );
        }
    
        return groups;
    }



    /**
     * Divide una oración en bloques compatibles con
     * los límites de legibilidad establecidos.
     *
     * Prioriza los puntos de separación naturales
     * y procura evitar bloques finales demasiado breves.
     *
     * Las palabras y sus intervalos temporales se
     * conservan íntegramente durante el procesamiento.
     *
     * @param sentence Palabras que componen la oración.
     * @returns Bloques resultantes de la división.
     */
    private splitSentence(sentence: WordTiming[]): WordTiming[][] {
    
        const groups: WordTiming[][] = [];
    
        let remaining = [...sentence];
    
        while (remaining.length > 0) {
    
        const maxEnd = this.findMaximumBlockEnd(remaining);
    
        // Si todas las palabras restantes caben dentro
        // de un bloque, no es necesario dividirlas.
        if (maxEnd === remaining.length) {
    
            groups.push(remaining);
    
            break;
        }
    
        // Seleccionar el punto de corte más conveniente
        // dentro de los límites disponibles.
        const splitIndex =
            this.findPreferredSplitIndex(
            remaining,
            maxEnd
            );
    
        groups.push(
            remaining.slice(0, splitIndex)
        );
    
        remaining = remaining.slice(splitIndex);
        }
    
        return groups;
    }


    /**
     * Determina la cantidad máxima de palabras
     * que pueden incorporarse al siguiente bloque.
     *
     * Evalúa progresivamente los límites de palabras
     * y caracteres, reutilizando las reglas existentes
     * de validación de tamaño.
     *
     * Garantiza que al menos una palabra sea procesada,
     * incluso cuando su longitud individual supere
     * el máximo de caracteres configurado.
     *
     * @param words Palabras pendientes de agrupación.
     * @returns Cantidad máxima de palabras admisibles.
     */
    private findMaximumBlockEnd(words: WordTiming[]): number {
    
        const group: WordTiming[] = [];
    
        for (const word of words) {
    
        if (
            group.length > 0 &&
            this.exceedsLimits(group, word)
        ) {
            break;
        }
    
        group.push(word);
        }
    
        return group.length;
    }
    
    /**
     * Determina si incorporar una palabra adicional
     * excedería los límites del bloque actual.
     *
     * @param group Palabras del bloque actual.
     * @param nextWord Próxima palabra de la narración.
     * @returns True si debe iniciarse un nuevo bloque.
     */
    private exceedsLimits(
      group: WordTiming[],
      nextWord: WordTiming
    ): boolean {
  
      const candidateText = [
        ...group,
        nextWord,
      ]
        .map(word => word.text)
        .join(" ");
  
      return (
        group.length + 1 > this.maxWordsPerBlock ||
  
        candidateText.length >
          this.maxCharactersPerBlock
      );
    }

    /**
     * Selecciona el punto de separación preferente
     * para un bloque que requiere dividirse.
     *
     * Prioriza las pausas naturales representadas
     * mediante signos de puntuación intermedios.
     *
     * Cuando no existe una pausa adecuada, utiliza
     * el límite máximo disponible y procura evitar
     * que el bloque restante contenga una sola palabra.
     *
     * @param words Palabras pendientes de agrupación.
     * @param maxEnd Cantidad máxima de palabras admisibles.
     * @returns Posición de corte dentro de la colección.
     */
    private findPreferredSplitIndex(words: WordTiming[], maxEnd: number): number {
    
        // Buscar desde el límite máximo hacia el inicio
        // para aprovechar el espacio disponible sin
        // generar bloques innecesariamente pequeños.
        for (
        let index = maxEnd;
        index >= this.minWordsPerBlock;
        index--
        ) {
    
        const previousWord = words[index - 1];
    
        const remainingWords = words.length - index;
    
        if (
            this.endsNaturalPause(previousWord.text) &&
            remainingWords >= this.minWordsPerBlock
        ) {
            return index;
        }
        }
    
        // Redistribuir palabras cuando el corte máximo
        // dejaría un bloque final demasiado pequeño.
        const remainingWords = words.length - maxEnd;
    
        const adjustedEnd =
        words.length - this.minWordsPerBlock;
    
        if (
        remainingWords < this.minWordsPerBlock &&
        adjustedEnd >= this.minWordsPerBlock
        ) {
    
        return adjustedEnd;
        }
    
        // Si no existe una alternativa adecuada,
        // respetar el límite máximo disponible.
        return maxEnd;
    }



    /**
     * Identifica signos de puntuación que representan
     * posibles pausas naturales dentro de una oración.
     *
     * Estos signos se utilizan como puntos de corte
     * preferentes cuando una oración necesita dividirse.
     *
     * También contempla signos seguidos de comillas
     * o paréntesis de cierre.
     *
     * @param text Texto de la palabra analizada.
     * @returns True si contiene puntuación de pausa.
     */
    private endsNaturalPause(text: string): boolean {
    
        return /[,;:]["'”’)\]]*$/u.test(text);
    }
    
    /**
     * Determina si una palabra representa el final
     * de una oración.
     *
     * Contempla signos de cierre, abreviaturas comunes
     * del idioma inglés y continuaciones de diálogos.
     *
     * Evita interpretar como oraciones independientes
     * expresiones como "Where are we going?" he asked.
     *
     * @param text Texto de la palabra actual.
     * @param nextText Texto de la siguiente palabra,
     * cuando existe.
     * @returns True si se identifica un final de oración.
     */
    private endsSentence(
        text: string,
        nextText?: string
    ): boolean {
    
        const hasEndingPunctuation =
        /[.!?…]["'”’)\]]*$/u.test(text);
    
        if (!hasEndingPunctuation) {
        return false;
        }
    
        // Si no existen palabras posteriores,
        // se considera finalizada la narración.
        if (!nextText) {
        return true;
        }
    
        // Evitar cortes después de tratamientos y
        // abreviaturas frecuentes del idioma inglés.
        const isAbbreviation =
        /^(Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St)\.$/i.test(text);
    
        if (isAbbreviation) {
        return false;
        }
    
        // Una pregunta o exclamación dentro de un diálogo
        // puede continuar con una atribución del narrador.
        const closesQuotedDialogue =
        /[!?]["”’']$/u.test(text);
    
        const continuesWithLowercase =
        /^\p{Ll}/u.test(nextText);
    
        if (
        closesQuotedDialogue &&
        continuesWithLowercase
        ) {
        return false;
        }
    
        return true;
    }
  
    // ======================================
    // CONSTRUCCIÓN DE BLOQUES
    // ======================================
  
    /**
     * Transforma los grupos de palabras en bloques
     * de subtítulos con intervalos de visualización.
     *
     * Cada bloque comienza cuando se pronuncia
     * su primera palabra y permanece visible hasta
     * el comienzo del siguiente bloque.
     *
     * El último bloque permanece visible hasta
     * finalizar el audio de la escena.
     *
     * Los intervalos individuales de pronunciación
     * se conservan sin modificaciones.
     *
     * @param groups Grupos ordenados de palabras.
     * @param durationMs Duración total del audio.
     * @returns Bloques de subtítulos sincronizados.
     */
    private buildSubtitles(
      groups: WordTiming[][],
      durationMs: number
    ): Subtitle[] {
  
      return groups.map((group, index) => {
  
        const nextGroup = groups[index + 1];
  
        const startMs = group[0].startMs;
  
        const endMs = nextGroup
          ? nextGroup[0].startMs
          : durationMs;
  
        // Evitar bloques sin duración efectiva
        // debido a intervalos temporales coincidentes.
        if (endMs <= startMs) {
          throw new Error(
            `Invalid subtitle interval at block ${index + 1}`
          );
        }
  
        return {
          startMs,
          endMs,
          text: group
            .map(word => word.text)
            .join(" "),
          words: group,
        };
      });
    }
  }