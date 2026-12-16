
const MODELOS_DEMO = [
  {
    marca: 'Toyota',
    modelo: 'Hilux',
    anios: [2018, 2020, 2022],
    motores: ['2.4 D-4D diésel', '2.8 GD-6 diésel'],
  },
  {
    marca: 'Toyota',
    modelo: 'Corolla',
    anios: [2019, 2021, 2023],
    motores: ['1.8 bencina', '2.0 híbrido'],
  },
  {
    marca: 'Toyota',
    modelo: 'Yaris',
    anios: [2018, 2020, 2022],
    motores: ['1.5 bencina'],
  },
  {
    marca: 'Nissan',
    modelo: 'Versa',
    anios: [2018, 2020, 2022],
    motores: ['1.6 bencina'],
  },
  {
    marca: 'Nissan',
    modelo: 'X-Trail',
    anios: [2019, 2021, 2023],
    motores: ['2.0 bencina', '2.5 bencina'],
  },
  {
    marca: 'Nissan',
    modelo: 'Navara',
    anios: [2018, 2021],
    motores: ['2.3 diésel', '2.5 diésel'],
  },
  {
    marca: 'Chevrolet',
    modelo: 'Sail',
    anios: [2018, 2020],
    motores: ['1.4 bencina'],
  },
  {
    marca: 'Chevrolet',
    modelo: 'D-Max',
    anios: [2018, 2020, 2022],
    motores: ['2.5 diésel', '3.0 diésel'],
  },
  {
    marca: 'Chevrolet',
    modelo: 'Onix',
    anios: [2020, 2022],
    motores: ['1.0 turbo bencina'],
  },
  {
    marca: 'Hyundai',
    modelo: 'Accent',
    anios: [2018, 2020, 2022],
    motores: ['1.6 bencina'],
  },
  {
    marca: 'Hyundai',
    modelo: 'Tucson',
    anios: [2019, 2021, 2023],
    motores: ['2.0 bencina', '1.6 turbo bencina'],
  },
  {
    marca: 'Hyundai',
    modelo: 'Porter',
    anios: [2018, 2021],
    motores: ['2.5 diésel'],
  },
  {
    marca: 'Kia',
    modelo: 'Río',
    anios: [2018, 2020, 2022],
    motores: ['1.4 bencina', '1.6 bencina'],
  },
  {
    marca: 'Kia',
    modelo: 'Sportage',
    anios: [2019, 2021, 2023],
    motores: ['2.0 bencina', '1.6 turbo bencina'],
  },
  {
    marca: 'Ford',
    modelo: 'Ranger',
    anios: [2018, 2020, 2022],
    motores: ['2.2 diésel', '3.2 diésel'],
  },
  {
    marca: 'Ford',
    modelo: 'Focus',
    anios: [2018, 2020],
    motores: ['1.6 bencina', '2.0 bencina'],
  },
  {
    marca: 'Volkswagen',
    modelo: 'Gol',
    anios: [2018, 2020],
    motores: ['1.6 bencina'],
  },
  {
    marca: 'Volkswagen',
    modelo: 'Amarok',
    anios: [2018, 2020, 2022],
    motores: ['2.0 diésel', '3.0 diésel'],
  },
  {
    marca: 'Volkswagen',
    modelo: 'Polo',
    anios: [2019, 2021],
    motores: ['1.6 bencina'],
  },
  {
    marca: 'Peugeot',
    modelo: '208',
    anios: [2018, 2020, 2022],
    motores: ['1.2 bencina', '1.6 bencina'],
  },
  {
    marca: 'Peugeot',
    modelo: 'Partner',
    anios: [2019, 2021],
    motores: ['1.6 diésel'],
  },
  {
    marca: 'Suzuki',
    modelo: 'Swift',
    anios: [2018, 2020, 2022],
    motores: ['1.2 bencina', '1.4 bencina'],
  },
  {
    marca: 'Suzuki',
    modelo: 'Vitara',
    anios: [2019, 2021, 2023],
    motores: ['1.6 bencina'],
  },
  {
    marca: 'Mazda',
    modelo: 'Mazda 3',
    anios: [2019, 2021, 2023],
    motores: ['1.6 bencina', '2.0 bencina'],
  },
  {
    marca: 'Mazda',
    modelo: 'CX-5',
    anios: [2019, 2021],
    motores: ['2.0 bencina', '2.5 bencina'],
  },
  {
    marca: 'Mitsubishi',
    modelo: 'L200',
    anios: [2018, 2020, 2022],
    motores: ['2.4 diésel'],
  },
  {
    marca: 'Renault',
    modelo: 'Duster',
    anios: [2018, 2020, 2022],
    motores: ['1.6 bencina', '2.0 bencina'],
  },
]

/**
 * categorias de repuestos asociadas a cada tipo de vehiculo de demo.
 * son ilustrativas: no reemplazan una verificacion real de compatibilidad.
 */
function categoriasDemo(modelo) {
  const nombre = modelo.toLowerCase()
  const base = ['motor', 'filtros', 'frenos']

  const utilitarios = [
    'hilux', 'x-trail', 'navara', 'd-max', 'tucson', 'sportage', 'ranger',
    'amarok', 'l200', 'duster', 'cx-5', 'vitara', 'porter', 'partner',
  ]

  if (utilitarios.some((palabra) => nombre.includes(palabra))) {
    return [...base, 'suspension', 'transmision', 'carroceria', 'iluminacion']
  }

  return [...base, 'electrico', 'iluminacion', 'accesorios']
}

export const VEHICULOS_DEMO = MODELOS_DEMO.flatMap((modelo, indiceModelo) =>
  modelo.anios.flatMap((anio, indiceAnio) =>
    modelo.motores.map((motor, indiceMotor) => ({
      id: `demo-${indiceModelo}-${indiceAnio}-${indiceMotor}`,
      marca: modelo.marca,
      modelo: modelo.modelo,
      anio,
      motor,
      categorias: categoriasDemo(modelo.modelo),
    })),
  ),
)
