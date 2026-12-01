import type {
    CharacterRegistry
  } from "../models/character";
  
  /**
   * Catálogo general de personajes de VideoCreator.
   *
   * Centraliza la identidad sonora y visual de los
   * personajes, diferenciando sus versiones adultas
   * e infantiles.
   */
  export const DEFAULT_CHARACTERS: CharacterRegistry = {
  
    // ======================================
    // PERSONAJES ADULTOS
    // ======================================
  
    tin: {
      name: "Tin",
  
      voice: {
        voice: "en-US-GuyNeural",
        rate: "-5%",
        pitch: "+0Hz",
      },
  
      highlightColor: "#60A5FA",
    },
  
    fax: {
      name: "Fax",
  
      voice: {
        voice: "en-US-EricNeural",
        rate: "+0%",
        pitch: "+0Hz",
      },
  
      highlightColor: "#FB923C",
    },
  
    nick: {
      name: "Nick",
  
      voice: {
        voice: "en-US-SteffanNeural",
        rate: "+5%",
        pitch: "+0Hz",
      },
  
      highlightColor: "#4ADE80",
    },
  
    // ======================================
    // PERSONAJES INFANTILES
    // ======================================
  
    kidTin: {
        name: "Tin",
        voice: {
          voice: "en-US-MichelleNeural",
          rate: "-5%",
          pitch: "+20Hz",
        },
        highlightColor: "#60A5FA",
      },
    
      kidFax: {
        name: "Fax",
        voice: {
          voice: "en-US-SteffanNeural",
          rate: "+5%",
          pitch: "+65Hz",
        },
        highlightColor: "#FB923C",
      },
    
      kidNick: {
        name: "Nick",
        voice: {
          voice: "en-US-SteffanNeural",
          rate: "+5%",
          pitch: "+50Hz",
        },
        highlightColor: "#4ADE80",
      },
  
  
    // ======================================
    // PERSONAJES SECUNDARIOS
    // ======================================
  
    missWilson: {
      name: "Miss Wilson",
  
      voice: {
        voice: "en-US-JennyNeural",
        rate: "-5%",
        pitch: "+0Hz",
      },
  
      highlightColor: "#C084FC",
    },
  
  };