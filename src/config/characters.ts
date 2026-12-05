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
        voice: "en-US-BrianNeural",
        rate: "-15%",
        pitch: "+5Hz",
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
    oldMan: {
      name: "Old Man",
      voice: {
        voice: "en-US-BrianNeural",
        rate: "-15%",
        pitch: "-25Hz",
      },
      highlightColor: "#D6D3D1",
    },
    waiter: {
      name: "Waiter",
      voice: {
        voice: "en-US-AndrewNeural",
        rate: "+0%",
        pitch: "+5Hz",
      },
      highlightColor: "#F5DEB3",
    },
    blue: {
      name: "Blue",
    
      voice: {
        voice: "en-US-AriaNeural",
        rate: "-15%",
        pitch: "-15Hz",
      },
    
      highlightColor: "#C084A5",
    },
  
  };