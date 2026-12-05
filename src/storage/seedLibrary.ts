import type { PdfDocumentMeta } from '../types/library';
import { createEducationalPdfBytes, type PdfPageContent } from '../utils/pdfGenerator';

interface SeedDefinition {
  meta: Omit<PdfDocumentMeta, 'fileSize' | 'createdAt' | 'updatedAt' | 'pageCount'>;
  pages: PdfPageContent[];
}

const now = Date.now();
const DAY = 24 * 60 * 60 * 1000;

const SEED_DEFINITIONS: SeedDefinition[] = [
  {
    meta: {
      id: 'seed-nt-math-10-2026',
      title: 'Next Toppers Class 10 Mathematics Standard Sample Paper 1',
      description:
        'Full-length CBSE 2026 pattern Mathematics Standard sample paper curated for Next Toppers batches, covering Real Numbers, Quadratics, Trigonometry, and Statistics with marking scheme.',
      classLevel: '10',
      subject: 'Mathematics',
      category: 'Next Toppers Papers',
      year: '2026',
      tags: ['Next Toppers', 'Standard Maths', 'Board 2026', 'Solutions'],
      featured: true,
      downloads: 1842,
      fileName: 'Siddharth_Studies_Next_Toppers_Class10_Maths_Paper1.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'General Instructions & Blueprint',
        subheading: 'Maximum Marks: 80  |  Duration: 3 Hours  |  Code: NT-MATH-10-01',
        lines: [
          'Section A consists of 20 Multiple Choice Questions (1 mark each).',
          'Section B consists of 5 Very Short Answer questions (2 marks each).',
          'Section C consists of 6 Short Answer questions (3 marks each).',
          'Section D consists of 4 Long Answer questions (5 marks each).',
          'Section E consists of 3 Case-Based integrated assessment units (4 marks each).',
          'Q1. If two positive integers p and q can be expressed as p = a*b^2 and q = a^3*b where a, b are prime numbers, find LCM(p, q).',
          'Q2. Find the discriminant of the quadratic equation 3x^2 - 2x + 1/3 = 0 and state the nature of its roots.',
          'Q3. Evaluate: 2 tan^2(45 deg) + cos^2(30 deg) - sin^2(60 deg).',
        ],
      },
      {
        heading: 'Section C & D: High-Weightage Board Problems',
        subheading: 'Detailed Step-by-Step Marking Scheme Included',
        lines: [
          'Q26. Prove that sqrt(5) is an irrational number using contradiction method. (3 Marks)',
          'Q27. A chord of a circle of radius 15 cm subtends an angle of 60 deg at the centre. Find the areas of the corresponding minor and major segments of the circle.',
          'Q32. A train travels a distance of 480 km at a uniform speed. If the speed had been 8 km/h less, it would have taken 3 hours more to cover the same distance. Find the original speed of the train.',
          'Answer Key Summary: Q1 -> a^3*b^2 | Q2 -> D = 0, real and equal roots | Q3 -> 2 | Q32 -> 40 km/h.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-cbse-sci-10-2026',
      title: 'CBSE Class 10 Science Official Pattern Sample Paper',
      description:
        'Competency-focused sample paper aligned with CBSE Class 10 Science syllabus across Chemical Reactions, Life Processes, Light Reflection, and Electricity.',
      classLevel: '10',
      subject: 'Science',
      category: 'CBSE Sample Papers',
      year: '2026',
      tags: ['CBSE Official', 'Physics', 'Chemistry', 'Biology'],
      featured: true,
      downloads: 2190,
      fileName: 'Siddharth_Studies_CBSE_Class10_Science_Sample_2026.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Section A: Competency & Assertion-Reasoning',
        subheading: 'Maximum Marks: 80  |  Time Allowed: 3 Hours',
        lines: [
          'Q1. MnO2 + 4HCl -> MnCl2 + 2H2O + Cl2. Identify the substance oxidized and the oxidizing agent in this redox reaction.',
          'Q2. Which part of the human nephron is primarily responsible for selective reabsorption of glucose and amino acids?',
          'Q3. A concave mirror produces a three times magnified real image of an object placed at 10 cm in front of it. Where is the image located?',
          'Q4. An electric bulb is rated 220 V and 100 W. When operated on 110 V, what will be the power consumed?',
        ],
      },
      {
        heading: 'Section B & C: Diagrams & Numericals',
        subheading: 'Key Concepts & Answer Highlights',
        lines: [
          'Answer Q1: HCl is oxidized to Cl2; MnO2 acts as the oxidizing agent.',
          'Answer Q3: Using m = -v/u = -3 and u = -10 cm, image distance v = -30 cm in front of the mirror.',
          'Answer Q4: Resistance R = V^2/P = 484 ohm. At 110 V, P = 110^2 / 484 = 25 W.',
          'Key Formula: Ohm Law V = I*R | Mirror Formula 1/f = 1/v + 1/u | Power P = V*I = I^2*R.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-pyq-sst-10-2025',
      title: 'CBSE Class 10 Social Science Previous Year Paper (Set 1)',
      description:
        'Solved board examination paper covering Rise of Nationalism in Europe, Resources & Development, Power Sharing, and Sectors of Indian Economy.',
      classLevel: '10',
      subject: 'Social Science',
      category: 'Previous Year Papers',
      year: '2025',
      tags: ['PYQ 2025', 'History', 'Civics', 'Map Work'],
      featured: true,
      downloads: 1415,
      fileName: 'Siddharth_Studies_Class10_SST_PYQ_2025.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'History & Democratic Politics Questions',
        subheading: 'Board Set 32/1/1  |  Solved Reference Guide',
        lines: [
          'Q1. Explain the role of Otto von Bismarck in the unification of Germany.',
          'Q2. Why did Mahatma Gandhi decide to call off the Non-Cooperation Movement in February 1922?',
          'Q3. Distinguish between horizontal and vertical distribution of power sharing in modern democracies.',
          'Q4. Compare the Organised and Unorganised sectors of employment with reference to worker security.',
        ],
      },
      {
        heading: 'Map Skill & Structured Value Points',
        subheading: 'Examiner Marking Breakdown',
        lines: [
          'Key Points for Germany Unification: Prussian army & bureaucracy, three wars over seven years (Austria, Denmark, France), proclamation at Versailles in 1871.',
          'Map Locations Checklist: Champaran (Bihar), Dandi (Gujarat), Bhakra Nangal Dam, Hirakud Dam, Tarapur Nuclear Plant.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-qb-physics-12-2026',
      title: 'Class 12 Physics Electrostatics & Current Electricity Question Bank',
      description:
        'Chapter-wise curated question bank containing 45 board-level numericals, Gauss Law derivations, Kirchhoff circuit problems, and case studies.',
      classLevel: '12',
      subject: 'Physics',
      category: 'Question Banks',
      year: '2026',
      tags: ['Class 12', 'Electrostatics', 'Derivations', 'Numericals'],
      featured: true,
      downloads: 980,
      fileName: 'Siddharth_Studies_Class12_Physics_Electrostatics_QB.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Chapter 1 & 2: Electric Charges, Fields & Potential',
        subheading: 'High-Yield Derivations & Numericals',
        lines: [
          'Q1. Derive an expression for the electric field intensity at a point on the equatorial line of an electric dipole.',
          'Q2. State Gauss Theorem in electrostatics. Use it to find the electric field due to an infinitely long straight uniformly charged wire.',
          'Q3. Three capacitors of capacitances 2 pF, 3 pF, and 4 pF are connected in parallel. Determine total capacitance and charge on each at 100 V.',
          'Formula Sheet: E = F/q | Flux = q_enclosed / epsilon_0 | C_parallel = C1 + C2 + C3.',
        ],
      },
      {
        heading: 'Chapter 3: Current Electricity Practice Problems',
        subheading: 'Drift Velocity & Kirchhoff Rules',
        lines: [
          'Q4. Establish the relation between drift velocity v_d and electric current I = n*e*A*v_d.',
          'Q5. State Kirchhoff junction rule and loop rule. Apply them to determine the balance condition of a Wheatstone bridge.',
          'Answer Q3: C_eq = 9 pF; Charges are 200 pC, 300 pC, and 400 pC respectively.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-notes-chem-11-2026',
      title: 'Class 11 Chemistry Thermodynamics & Equilibrium Chapter Notes',
      description:
        'Concise visual revision notes covering First Law of Thermodynamics, Enthalpy, Gibbs Free Energy, Le Chatelier Principle, and pH calculations.',
      classLevel: '11',
      subject: 'Chemistry',
      category: 'Notes & Study Materials',
      year: '2026',
      tags: ['Revision Notes', 'Thermodynamics', 'Equilibrium', 'Class 11'],
      featured: false,
      downloads: 745,
      fileName: 'Siddharth_Studies_Class11_Chemistry_Notes.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Thermodynamics Core Laws & Equations',
        subheading: 'Quick Revision Summary Sheet',
        lines: [
          'First Law of Thermodynamics: delta_U = q + w (IUPAC sign convention: work done on the system is positive).',
          'Enthalpy Relation: delta_H = delta_U + delta_ng * R * T.',
          'Gibbs Energy Spontaneity Criterion: delta_G = delta_H - T * delta_S. Process is spontaneous when delta_G < 0.',
          'Relation between Kp and Kc: Kp = Kc * (R*T)^(delta_ng).',
        ],
      },
      {
        heading: 'Ionic Equilibrium & Le Chatelier Summary',
        subheading: 'Acid-Base & Buffer Essentials',
        lines: [
          'pH = -log10[H+] and pH + pOH = 14 at 298 K.',
          'Henderson-Hasselbalch Equation (Acidic Buffer): pH = pKa + log([Salt]/[Acid]).',
          'Note: Increasing pressure shifts equilibrium toward the side with fewer gaseous moles.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-practice-math-9-2026',
      title: 'Class 9 Mathematics Practice Paper: Triangles & Polynomials',
      description:
        'Timed practice test paper for Class 9 students focusing on algebraic identities, factor theorem, congruence criteria, and coordinate geometry.',
      classLevel: '9',
      subject: 'Mathematics',
      category: 'Practice Papers',
      year: '2026',
      tags: ['Class 9', 'Polynomials', 'Geometry', 'Practice Test'],
      featured: false,
      downloads: 612,
      fileName: 'Siddharth_Studies_Class9_Maths_Practice.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Practice Test: Algebra & Euclidean Geometry',
        subheading: 'Time: 90 Minutes  |  Maximum Marks: 40',
        lines: [
          'Q1. Factorize completely: 12x^2 - 7x + 1.',
          'Q2. Without actually calculating the cubes, find the value of (-12)^3 + (7)^3 + (5)^3.',
          'Q3. In an isosceles triangle ABC with AB = AC, the bisectors of angle B and angle C intersect at O. Prove that OB = OC.',
          'Answer 1: (3x - 1)(4x - 1) | Answer 2: Since a + b + c = 0, sum of cubes = 3abc = -1260.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-nt-eng-10-2026',
      title: 'Next Toppers Class 10 English Language & Literature Master Paper',
      description:
        'Complete reading comprehension, analytical paragraph writing, grammar editing, and literature extract questions prepared for Class 10 board revision.',
      classLevel: '10',
      subject: 'English',
      category: 'Next Toppers Papers',
      year: '2026',
      tags: ['Next Toppers', 'English', 'Grammar', 'Literature'],
      featured: false,
      downloads: 1120,
      fileName: 'Siddharth_Studies_Next_Toppers_Class10_English.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Section A & B: Reading, Grammar & Writing Skills',
        subheading: 'Board Format 80 Marks',
        lines: [
          'Section A: Discursive Passage & Case-Based Factual Passage with vocabulary and inference items.',
          'Section B: Formal Letter to the Editor on digital literacy and Analytical Paragraph based on survey bar graph.',
          'Grammar Drill: Determiners, Tenses, Modals, Subject-Verb Concord, and Reported Speech.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-nt-sci-10-2026',
      title: 'Next Toppers Class 10 Science Abhay Series Sample Paper',
      description:
        'Board-level Class 10 Science mock paper with assertion-reason questions, circuit numericals, and organic carbon reactions.',
      classLevel: '10',
      subject: 'Science',
      category: 'Next Toppers Papers',
      year: '2026',
      tags: ['Next Toppers', 'Science', 'Abhay Series', 'Board 2026'],
      featured: false,
      downloads: 1380,
      fileName: 'Siddharth_Studies_Next_Toppers_Class10_Science_Abhay.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Abhay Series: Chemistry & Physics Highlights',
        subheading: 'Maximum Marks: 80  |  Class 10 Science',
        lines: [
          'Q1. Write the balanced chemical equation for thermal decomposition of ferrous sulphate crystals.',
          'Q2. Draw ray diagrams showing image formation by a convex lens when an object is placed between F1 and 2F1.',
          'Q3. Define homologous series. Write the molecular formula of the first two members of the alkyne series.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-pw-sci-udaan-10-2026',
      title: 'Physics Wallah Class 10 Science Udaan Sample Paper',
      description:
        'Udaan batch Class 10 Science full-syllabus test paper covering Light, Electricity, Life Processes, and Carbon Compounds with detailed solutions.',
      classLevel: '10',
      subject: 'Science',
      category: 'Physics Wallah Papers',
      year: '2026',
      tags: ['Physics Wallah', 'PW', 'Udaan', 'Class 10 Science'],
      featured: true,
      downloads: 1940,
      fileName: 'Siddharth_Studies_Physics_Wallah_Udaan_Class10_Science.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Physics Wallah Udaan Batch: Board Mock Paper',
        subheading: 'Maximum Marks: 80  |  Duration: 3 Hours',
        lines: [
          'Q1. Two resistors of 6 ohm and 12 ohm are connected in parallel across a 12 V battery. Calculate total current drawn.',
          'Q2. Explain double circulation in human beings and state why separation of oxygenated and deoxygenated blood is necessary.',
          'Q3. What is esterification? Give the chemical equation for the reaction between ethanoic acid and ethanol.',
          'Answer Q1: R_eq = (6 * 12) / (6 + 12) = 4 ohm. Total current I = V / R_eq = 12 / 4 = 3 A.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-pw-math-victory-10-2026',
      title: 'Physics Wallah Class 10 Mathematics Standard Victory Sheet',
      description:
        'High-scoring PW Victory practice sheet featuring quadratic applications, coordinate geometry, surface areas, and trigonometric identities.',
      classLevel: '10',
      subject: 'Mathematics',
      category: 'Physics Wallah Papers',
      year: '2026',
      tags: ['Physics Wallah', 'PW', 'Mathematics', 'Victory Sheet'],
      featured: false,
      downloads: 1265,
      fileName: 'Siddharth_Studies_Physics_Wallah_Class10_Maths_Victory.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'PW Victory Practice Sheet: Algebra & Trigonometry',
        subheading: 'Board Practice Series  |  Class 10 Standard Maths',
        lines: [
          'Q1. Prove that (sin A + cosec A)^2 + (cos A + sec A)^2 = 7 + tan^2(A) + cot^2(A).',
          'Q2. Find the ratio in which the line segment joining A(1, -5) and B(-4, 5) is divided by the x-axis.',
          'Q3. A solid metallic sphere of radius 4.2 cm is melted and recast into a cylinder of radius 6 cm. Find the height of the cylinder.',
          'Answer Q2: Ratio 1 : 1, point of intersection (-3/2, 0). Answer Q3: h = 2.744 cm.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-pw-phy-arjuna-12-2026',
      title: 'Physics Wallah Class 12 Physics Ray Optics & Magnetism Bank',
      description:
        'Curated PW Class 12 Physics board question bank with Biot-Savart derivations, lens maker formula numericals, and prism angle problems.',
      classLevel: '12',
      subject: 'Physics',
      category: 'Physics Wallah Papers',
      year: '2026',
      tags: ['Physics Wallah', 'PW', 'Class 12', 'Optics', 'Magnetism'],
      featured: false,
      downloads: 1090,
      fileName: 'Siddharth_Studies_Physics_Wallah_Class12_Physics_Bank.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Class 12 Physics: Moving Charges & Ray Optics',
        subheading: 'PW Board & Competitive Foundation Bank',
        lines: [
          'Q1. State Biot-Savart Law and derive the magnetic field at the centre of a circular current-carrying loop.',
          'Q2. Derive the Lens Maker Formula for a thin double convex lens of refractive index n.',
          'Q3. A ray of light passes through an equilateral glass prism such that angle of incidence equals angle of emergence (45 deg). Find angle of minimum deviation.',
          'Answer Q3: delta_m = 2*i - A = 90 - 60 = 30 degrees.',
        ],
      },
    ],
  },
  {
    meta: {
      id: 'seed-other-formula-handbook-2026',
      title: 'Complete Board Exam Formula & Constant Handbook (Classes 9-12)',
      description:
        'Pocket reference sheet containing essential Mathematics, Physics, and Chemistry formulas, SI units, trigonometric tables, and physical constants.',
      classLevel: '12',
      subject: 'Physics',
      category: 'Other PDFs',
      year: '2026',
      tags: ['Formula Sheet', 'Constants', 'Quick Reference'],
      featured: false,
      downloads: 1560,
      fileName: 'Siddharth_Studies_Formula_Handbook.pdf',
      isSeeded: true,
    },
    pages: [
      {
        heading: 'Universal Physical Constants & Maths Identities',
        subheading: 'Quick Pre-Exam Reference',
        lines: [
          'Speed of light c = 3.0 x 10^8 m/s | Planck constant h = 6.626 x 10^-34 J.s',
          'Universal Gas Constant R = 8.314 J/mol.K | Avogadro Number N_A = 6.022 x 10^23 mol^-1',
          'Trigonometry: sin^2(x) + cos^2(x) = 1 | 1 + tan^2(x) = sec^2(x) | 1 + cot^2(x) = cosec^2(x)',
          'Calculus: d/dx(x^n) = n*x^(n-1) | Integral(1/x dx) = ln|x| + C',
        ],
      },
    ],
  },
];

export interface SeedDocumentPayload {
  meta: PdfDocumentMeta;
  pdfBuffer: ArrayBuffer;
}

export function buildSeedDocuments(): SeedDocumentPayload[] {
  return SEED_DEFINITIONS.map((def, index) => {
    const bytes = createEducationalPdfBytes({
      title: def.meta.title,
      subjectLabel: def.meta.subject,
      classLabel: `Class ${def.meta.classLevel}`,
      categoryLabel: def.meta.category,
      year: def.meta.year,
      pages: def.pages,
    });
    const timestamp = now - (SEED_DEFINITIONS.length - index) * DAY;
    const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;
    return {
      meta: {
        ...def.meta,
        fileSize: bytes.byteLength,
        pageCount: def.pages.length,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      pdfBuffer: buffer,
    };
  });
}
