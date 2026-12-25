// Each row gives the name, description and any examples beyond the value itself.
const constants = [
  // Universal constants
  ['speedOfLight', 'Speed of light in vacuum.', 'speedOfLight * 1 ms to km'],
  ['gravitationConstant', 'Newtonian constant of gravitation.'],
  ['planckConstant', 'Planck constant, relating photon energy to frequency.', 'planckConstant * speedOfLight to eV nm'],
  ['reducedPlanckConstant', 'Planck constant divided by 2 pi.', 'planckConstant / tau'],

  // Electromagnetic constants
  ['magneticConstant', 'Magnetic permeability of vacuum.'],
  ['electricConstant', 'Electric permittivity of vacuum.'],
  ['vacuumImpedance', 'Characteristic impedance of vacuum.'],
  ['coulomb', 'Deprecated alias for coulombConstant.', 'coulombConstant'],
  ['coulombConstant', 'Constant of proportionality in Coulomb\'s law.'],
  ['elementaryCharge', 'Electric charge of a proton.'],
  ['bohrMagneton', 'Unit used to express the magnetic moment of an electron.'],
  ['conductanceQuantum', 'Quantum of electrical conductance.'],
  ['inverseConductanceQuantum', 'Reciprocal of the conductance quantum.', 'inv(conductanceQuantum) to ohm'],
  ['magneticFluxQuantum', 'Quantum of magnetic flux in a superconductor.'],
  ['nuclearMagneton', 'Unit of magnetic moment used for atomic nuclei.'],
  ['klitzing', 'Von Klitzing constant, the quantum of Hall resistance.'],

  // Atomic and nuclear constants
  ['bohrRadius', 'Radius of the first orbit in the Bohr model of hydrogen.', 'bohrRadius to pm'],
  ['classicalElectronRadius', 'Classical electron radius.'],
  ['electronMass', 'Rest mass of an electron.', 'electronMass * square(speedOfLight) to keV'],
  ['fermiCoupling', 'Fermi coupling constant for the weak interaction.'],
  ['fineStructure', 'Dimensionless strength of the electromagnetic interaction.', 'inv(fineStructure)'],
  ['hartreeEnergy', 'Atomic unit of energy.'],
  ['protonMass', 'Rest mass of a proton.', 'protonMass / electronMass'],
  ['deuteronMass', 'Rest mass of a deuterium nucleus.'],
  ['neutronMass', 'Rest mass of a neutron.'],
  ['quantumOfCirculation', 'Planck constant divided by twice the electron mass.'],
  ['rydberg', 'Rydberg constant for an infinitely heavy nucleus.', 'inv(rydberg) to nm'],
  ['thomsonCrossSection', 'Cross section for Thomson scattering by a free electron.'],
  ['weakMixingAngle', 'Squared sine of the weak mixing angle.'],
  ['efimovFactor', 'Length scaling factor for successive Efimov states of three identical bosons.'],

  // Physico-chemical constants
  ['atomicMass', 'One twelfth of the mass of a carbon-12 atom.'],
  ['avogadro', 'Number of particles per mole.', '2 mol * avogadro'],
  ['boltzmann', 'Boltzmann constant, relating temperature to energy.', 'boltzmann to eV/K'],
  ['faraday', 'Electric charge of one mole of protons.', 'elementaryCharge * avogadro to C/mol'],
  ['firstRadiation', 'First radiation constant in Planck\'s law.'],
  ['loschmidt', 'Number of particles per unit volume of an ideal gas at 273.15 K and 101.325 kPa.'],
  ['gasConstant', 'Molar gas constant in the ideal gas law.', 'boltzmann * avogadro'],
  ['molarPlanckConstant', 'Product of the Planck and Avogadro constants.'],
  ['molarVolume', 'Molar volume of an ideal gas at 273.15 K and 101.325 kPa.', 'molarVolume to l/mol'],
  ['sackurTetrode', 'Sackur-Tetrode constant at 1 K and 101.325 kPa.'],
  ['secondRadiation', 'Second radiation constant in Planck\'s law.'],
  ['stefanBoltzmann', 'Constant relating the power radiated per unit area of a black body to the fourth power of its temperature.'],
  ['wienDisplacement', 'Product of the peak wavelength of black-body radiation and the absolute temperature.', 'wienDisplacement to mm K'],

  // Adopted values
  ['molarMass', 'Molar mass constant, one twelfth of the molar mass of carbon-12.'],
  ['molarMassC12', 'Molar mass of carbon-12.'],
  ['gravity', 'Standard acceleration due to gravity on Earth.', '2 kg * gravity to N'],

  // Natural units
  ['planckLength', 'Planck unit of length.'],
  ['planckMass', 'Planck unit of mass.'],
  ['planckTime', 'Time for light to travel one Planck length in vacuum.'],
  ['planckCharge', 'Planck unit of electric charge.'],
  ['planckTemperature', 'Planck unit of temperature.']
]

export const physicalConstantsDocs = {}
for (const [name, description, ...examples] of constants) {
  physicalConstantsDocs[name] = {
    name,
    category: 'Constants',
    syntax: [name],
    description,
    examples: [name, ...examples],
    seealso: []
  }
}
