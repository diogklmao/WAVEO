export interface SpotPhoto {
  alt: string;
  author: string;
  title: string;
  source: string;
  license: string;
  licenseUrl: string;
}

export const spotPhotos: Readonly<Record<string, SpotPhoto | undefined>> = {
  "bico-do-cabedelo": {
    alt: "Ondas no areal do Cabedelo, com os molhes da barra e a Foz do Douro ao fundo",
    author: "Joseolgon",
    title: "Cabedelo do Douro.jpg",
    source: "https://commons.wikimedia.org/wiki/File:Cabedelo_do_Douro.jpg",
    license: "CC BY-SA 4.0",
    licenseUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
  },
  "matosinhos": {
    "alt": "Surfista numa onda junto ao terminal de cruzeiros de Matosinhos",
    "author": "Bex Walton from London, England",
    "title": "Surfer on Matosinhos beach (51705869637).jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Surfer_on_Matosinhos_beach_(51705869637).jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "leca-da-palmeira": {
    "alt": "Marginal e costa rochosa de Leça da Palmeira",
    "author": "LonEMedia",
    "title": "Praia de Leça da Palmeira - Leça da Palmeira, Portugal.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Praia_de_Le%C3%A7a_da_Palmeira_-_Le%C3%A7a_da_Palmeira,_Portugal.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  },
  "espinho": {
    "alt": "Barracas de praia coloridas no areal de Espinho",
    "author": "Romain.D.C",
    "title": "Praia de Espinho - panoramio.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Praia_de_Espinho_-_panoramio.jpg",
    "license": "CC BY 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/3.0"
  },
  "peniche": {
    "alt": "Entrada do porto e costa de Peniche, vista de Supertubos",
    "author": "Vitor Oliveira from Torres Vedras, PORTUGAL",
    "title": "Praia dos Supertubos - Peniche - Portugal (51531948162).jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Praia_dos_Supertubos_-_Peniche_-_Portugal_(51531948162).jpg",
    "license": "CC BY-SA 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/2.0"
  },
  "ericeira": {
    "alt": "Areal e linha de costa na Ericeira",
    "author": "lele3100",
    "title": "Ericeira (1414286494).jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Ericeira_(1414286494).jpg",
    "license": "CC BY 2.0",
    "licenseUrl": "https://creativecommons.org/licenses/by/2.0"
  },
  "costa-da-caparica": {
    "alt": "Surfista entre a espuma das ondas na Costa da Caparica",
    "author": "Alvesgaspar",
    "title": "Caparica December 2011-1a.jpg",
    "source": "https://commons.wikimedia.org/wiki/File:Caparica_December_2011-1a.jpg",
    "license": "CC BY-SA 3.0",
    "licenseUrl": "https://creativecommons.org/licenses/by-sa/3.0"
  }
};
