const KALIPTRA = {
  location: "InterCity Urban Corredor, El Marqués, Querétaro",
  properties: [
    { id:"singapur", name:"Casa Singapur", type:"Casa", area:150, beds:3, baths:3.5, price:2905550, note:"Una recámara en planta baja y terraza en planta alta.", photos:["06033","05974","05978","05996","06003","06009","06014","06032"] },
    { id:"loft-studio", name:"Loft Studio", type:"Departamento", area:69, beds:2, baths:2, price:null, note:"Departamento de dos recámaras con un estudio independiente.", photos:["05797","05800","05799","05804","05809","05806","05810"] },
    { id:"loft-master", name:"Loft Master", type:"Departamento", area:69, beds:2, baths:2, price:null, note:"Recámara principal con espacio para cama king size.", photos:["06037","05813","05814","05817","05831","05821","05820"] },
    { id:"milan", name:"Casa Milán", type:"Casa", area:94, beds:3, baths:2.5, price:null, note:"Modelo con tres recámaras, dos baños completos y un medio baño.", photos:["06036","05835","05837","05838","05861","05847","05865"] },
    { id:"sydney", name:"Casa Sydney", type:"Casa", area:99, beds:3, baths:3, price:null, note:"Tres recámaras, una de ellas en planta baja.", photos:["06035","05871","05874","05877","05883","05892","05901","05906"] },
    { id:"sao-paulo", name:"Casa São Paulo", type:"Casa", area:110, beds:3, baths:2.5, price:null, note:"Modelo con tres recámaras, dos baños completos y un medio baño.", photos:["06034","05913","05922","05958","05951","05953","05964"] },
  ],
};

// La función de contacto usa este mismo catálogo; no mantiene otra lista de propiedades.
if (typeof module !== "undefined" && module.exports) module.exports = KALIPTRA;
