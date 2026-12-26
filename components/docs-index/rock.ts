// 每一科那層岩石的底色、字色，和一張自己拍的野外照
const P = "/img/places/";
export const ROCK: Record<string, { c: string; light?: boolean; photo: string }> = {
  "structural-geology": { c: "#d2b88c", photo: `${P}2026-11-25-092213/3.jpg` },
  "structural-geology-ntnu": { c: "#8b9992", photo: `${P}2026-11-25-091958/7.jpg` },
  geochemistry: { c: "#3a6670", light: true, photo: `${P}2026-11-25-091958/6.jpg` },
  "earth-materials": { c: "#cdb3a1", photo: `${P}2026-11-25-093223/1.jpg` },
  mineralogy: { c: "#3a4669", light: true, photo: `${P}2026-11-25-091958/5.jpg` },
  geophysics: { c: "#d9c199", photo: `${P}2026-11-25-092529/2.jpg` },
  "earth-interior": { c: "#33294f", light: true, photo: `${P}2026-11-25-092653/1.jpg` },
  "general-geology": { c: "#b08f6b", photo: `${P}2026-11-25-091958/9.jpg` },
  astronomy: { c: "#232a45", light: true, photo: `${P}2026-10-26-021420/5.jpg` },
  "earth-science": { c: "#b3cbd2", photo: `${P}2026-11-25-091958/1.jpg` },
};
