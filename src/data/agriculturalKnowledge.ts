import type {
  AgriculturalGuideItem,
  CropKnowledgeItem,
} from '../types';

export const HERO_FARMER_IMAGE = '/src/assets/images/hero_agropulse_farmer_1797063281738.jpg';
export const DIAGNOSIS_LEAF_IMAGE = '/src/assets/images/diagnosis_banner_leaf_1797063281644.jpg';
export const CASSAVA_FIELD_IMAGE = '/src/assets/images/crop_cassava_field_1797063280773.jpg';
export const MAIZE_HARVEST_IMAGE = '/src/assets/images/crop_maize_harvest_1797063282408.jpg';
export const COCOA_PODS_IMAGE = '/src/assets/images/crop_cocoa_pods_1797063282014.jpg';
export const EXTENSION_VISIT_IMAGE = '/src/assets/images/community_extension_visit_1797063283154.jpg';

export const NIGERIA_LOCATIONS: Array<{
  state: string;
  city: string;
  region: string;
  lat: number;
  lon: number;
}> = [
  { state: 'Oyo', city: 'Ibadan', region: 'South-West Nigeria', lat: 7.3775, lon: 3.947 },
  { state: 'Lagos', city: 'Ikorodu', region: 'South-West Nigeria', lat: 6.6194, lon: 3.5105 },
  { state: 'Ogun', city: 'Abeokuta', region: 'South-West Nigeria', lat: 7.1475, lon: 3.3619 },
  { state: 'Ondo', city: 'Akure', region: 'South-West Nigeria', lat: 7.2571, lon: 5.2058 },
  { state: 'Kano', city: 'Kano', region: 'North-West Nigeria', lat: 12.0022, lon: 8.592 },
  { state: 'Kaduna', city: 'Zaria', region: 'North-West Nigeria', lat: 11.0855, lon: 7.7199 },
  { state: 'Benue', city: 'Makurdi', region: 'North-Central Nigeria', lat: 7.7336, lon: 8.5361 },
  { state: 'FCT', city: 'Abuja', region: 'North-Central Nigeria', lat: 9.0765, lon: 7.3986 },
  { state: 'Enugu', city: 'Enugu', region: 'South-East Nigeria', lat: 6.4584, lon: 7.5464 },
  { state: 'Rivers', city: 'Port Harcourt', region: 'South-South Nigeria', lat: 4.8156, lon: 7.0498 },
  { state: 'Ashanti (Ghana)', city: 'Kumasi', region: 'West Africa', lat: 6.6885, lon: -1.6244 },
  { state: 'Greater Accra (Ghana)', city: 'Accra', region: 'West Africa', lat: 5.6037, lon: -0.187 },
];

export const CROP_KNOWLEDGE_BASE: CropKnowledgeItem[] = [
  {
    id: 'cassava',
    name: 'Cassava',
    scientificName: 'Manihot esculenta',
    category: 'Root & Tuber',
    imageUrl: CASSAVA_FIELD_IMAGE,
    summary:
      'Staple West African root crop resilient to drought, widely grown by smallholder farmers across Southern, Middle Belt, and Northern Nigeria.',
    optimalConditions: '25–32°C, well-drained sandy-loam ridges, 1,000–1,500 mm annual rainfall.',
    diseases: [
      {
        name: 'Cassava Mosaic Disease (CMD)',
        pathogenType: 'Begomovirus (transmitted by whiteflies & infected stem cuttings)',
        symptoms: [
          'Yellow and pale-green mottled mosaic patches on young leaves',
          'Twisted, narrowed, or distorted leaf blades',
          'Stunted plant canopy and reduced tuber size',
        ],
        causes: [
          'Planting infected stem cuttings from previous harvests',
          'High populations of Bemisia tabaci whiteflies spreading virus between farms',
        ],
        prevention: [
          'Use certified disease-free resistant varieties (e.g., IITA TME 419 or TMS varieties)',
          'Source stem cuttings strictly from symptom-free mother plants',
          'Inspect plots weekly during the first 3 months after planting',
        ],
        management: [
          'Rogue (uproot and destroy) severely infected young plants early to stop field spread',
          'Intercrop with maize or cowpea to slow whitefly movement',
          'Report widespread symptom clusters to your local ADP extension officer',
        ],
        pesticideSafetyNote:
          'Do not apply unapproved insecticides. Consult an extension officer before considering any registered whitefly vector control, and always follow label safety instructions.',
      },
      {
        name: 'Cassava Bacterial Blight (CBB)',
        pathogenType: 'Bacterium (Xanthomonas phaseoli pv. manihotis)',
        symptoms: [
          'Angular water-soaked leaf spots that turn brown and dry',
          'Wilting of shoot tips and sticky gum exudate on stems',
          'Dieback of upper stems during rainy periods',
        ],
        causes: ['Rain splash dispersal', 'Infected planting stakes', 'Contaminated farm tools'],
        prevention: [
          'Disinfect cutlasses between fields and plant resistant cultivars',
          'Avoid moving cuttings from known CBB-affected areas',
        ],
        management: [
          'Prune and burn badly blighted shoots away from healthy rows',
          'Rotate cassava with legumes after harvest',
        ],
        pesticideSafetyNote:
          'Bactericides are rarely economical or recommended for smallholder cassava; focus on clean planting material and resistant varieties.',
      },
    ],
  },
  {
    id: 'maize',
    name: 'Maize',
    scientificName: 'Zea mays',
    category: 'Cereal Grain',
    imageUrl: MAIZE_HARVEST_IMAGE,
    summary:
      'Essential cereal crop across Nigeria’s savanna and forest zones, sensitive to foliar fungal blights, streak virus, and fall armyworm.',
    optimalConditions: '20–30°C, deep fertile loam, steady moisture from tasseling to grain fill.',
    diseases: [
      {
        name: 'Northern Corn Leaf Blight',
        pathogenType: 'Fungus (Exserohilum turcicum)',
        symptoms: [
          'Long, cigar-shaped greyish-green to tan lesions along leaf veins',
          'Lesions merge in humid weather, scorching large areas of foliage',
        ],
        causes: ['Warm humid weather', 'Crop residue from previous infected maize seasons'],
        prevention: [
          'Plant tolerant maize hybrids adapted to your ecological zone',
          'Rotate maize with cowpea, soybean, or groundnut',
          'Deep-incorporate or compost infected crop residues after harvest',
        ],
        management: [
          'Improve field drainage and avoid excessive nitrogen over-application',
          'Seek guidance from an agricultural extension officer if blight hits before tasseling',
        ],
        pesticideSafetyNote:
          'Only use locally approved fungicides when advised by a qualified extension officer, wearing full protective gloves and mask per product label.',
      },
      {
        name: 'Maize Streak Virus (MSV)',
        pathogenType: 'Mastrevirus (Cicadulina leafhopper vector)',
        symptoms: [
          'Continuous narrow white-to-yellow broken streaks parallel to leaf veins',
          'Severe stunting when infection occurs within 3 weeks of emergence',
        ],
        causes: ['Leafhopper feeding', 'Late staggered planting near older infected maize'],
        prevention: [
          'Plant early at the onset of rains with MSV-tolerant varieties',
          'Clear grassy weeds around field borders before sowing',
        ],
        management: [
          'Remove early-stunted plants to reduce inoculum',
          'Coordinate synchronous planting windows across neighboring farms',
        ],
        pesticideSafetyNote:
          'Follow national regulations if vector control is needed; never apply unregistered agrochemicals.',
      },
    ],
  },
  {
    id: 'tomato',
    name: 'Tomato',
    scientificName: 'Solanum lycopersicum',
    category: 'Horticultural Vegetable',
    summary:
      'High-value vegetable crop widely cultivated in Northern dry-season irrigation schemes and Southern peri-urban farms.',
    optimalConditions: '21–28°C, staked plants, well-drained soil, avoid wetting foliage late in day.',
    diseases: [
      {
        name: 'Early Blight',
        pathogenType: 'Fungus (Alternaria solani)',
        symptoms: [
          'Dark brown spots with concentric target-board rings on older lower leaves',
          'Yellow halo around leaf lesions followed by premature leaf drop',
        ],
        causes: ['Warm humid weather', 'Overhead splash irrigation', 'Poor spacing'],
        prevention: [
          'Stake and prune tomato plants to boost airflow',
          'Mulch soil surface to prevent rain splash onto lower leaves',
          'Water at the base early in the morning',
        ],
        management: [
          'Remove and dispose of heavily spotted lower leaves promptly',
          'Rotate out of solanaceous crops (tomato, pepper, eggplant) for 2–3 seasons',
        ],
        pesticideSafetyNote:
          'If applying an approved copper or protectant fungicide, strictly observe pre-harvest interval (PHI) on the product label.',
      },
      {
        name: 'Late Blight',
        pathogenType: 'Oomycete (Phytophthora infestans)',
        symptoms: [
          'Irregular water-soaked dark green to black lesions expanding rapidly',
          'White cottony growth on leaf undersides during cool wet mornings',
        ],
        causes: ['Cool nights paired with prolonged rain or heavy dew'],
        prevention: ['Avoid planting in poorly drained valleys during peak wet season'],
        management: [
          'Act quickly upon first spots; isolate affected rows and consult extension support',
        ],
        pesticideSafetyNote:
          'Never mix unlabelled chemicals. Check local NAFDAC-registered crop protection guidance.',
      },
    ],
  },
  {
    id: 'pepper',
    name: 'Pepper',
    scientificName: 'Capsicum annuum / chinense',
    category: 'Horticultural Vegetable',
    summary:
      'Includes tatashe, rodo (habanero), and chili varieties central to Nigerian kitchens and smallholder income.',
    optimalConditions: '22–30°C, fertile loamy soil, raised beds during wet season.',
    diseases: [
      {
        name: 'Cercospora Leaf Spot (Frogeye Leaf Spot)',
        pathogenType: 'Fungus (Cercospora capsici)',
        symptoms: [
          'Circular spots with light-grey centers and dark brown borders on leaves',
          'Severe defoliation exposing fruits to sunscald',
        ],
        causes: ['High humidity, dense shade, overhead watering'],
        prevention: ['Use clean nursery trays, proper spacing, and raised beds'],
        management: ['Remove fallen infected leaves and keep weeds controlled'],
        pesticideSafetyNote:
          'Wear PPE and follow label dilution and harvest waiting days for any approved treatment.',
      },
      {
        name: 'Pepper Leaf Curl / Viral Complex',
        pathogenType: 'Viruses transmitted by aphids and whiteflies',
        symptoms: ['Upward or downward curling of young leaves', 'Yellowing and stunted blossoms'],
        causes: ['Sap-sucking insects and infected transplants'],
        prevention: ['Screen nursery beds with fine insect netting'],
        management: ['Remove early infected seedlings and control surrounding weed hosts'],
        pesticideSafetyNote: 'Avoid broad-spectrum spraying that kills beneficial ladybird predators.',
      },
    ],
  },
  {
    id: 'cocoa',
    name: 'Cocoa',
    scientificName: 'Theobroma cacao',
    category: 'Tree Cash Crop',
    imageUrl: COCOA_PODS_IMAGE,
    summary:
      'Major export tree crop in Ondo, Cross River, Osun, Ogun, Edo, and Ghana’s forest belt; highly vulnerable to wet-season pod rot.',
    optimalConditions: 'Humid forest shade (21–32°C), regular pruning for light and airflow.',
    diseases: [
      {
        name: 'Cocoa Black Pod Disease',
        pathogenType: 'Oomycete (Phytophthora megakarya / P. palmivora)',
        symptoms: [
          'Small dark brown water-soaked lesions on pods that rapidly turn black',
          'White powdery spore coating in humid mornings',
          'Leaves and shoots may also show dark necrotic blights',
        ],
        causes: ['Heavy rainfall, dense unpruned shade, infected mummified pods left on trees'],
        prevention: [
          'Prune cocoa canopy and shade trees before the rains to improve airflow',
          'Harvest ripe pods frequently and remove mummified pods from trees and soil',
        ],
        management: [
          'Remove infected pods immediately and bury or compost safely away from healthy trees',
          'Clear undergrowth weeds beneath trees to reduce splash humidity',
        ],
        pesticideSafetyNote:
          'Follow CRIN/national cocoa board guidelines for any approved fungicide application; keep chemical containers away from streams.',
      },
    ],
  },
  {
    id: 'yam',
    name: 'Yam',
    scientificName: 'Dioscorea rotundata / alata',
    category: 'Root & Tuber',
    summary:
      'Culturally and economically vital tuber crop in Nigeria’s Benue, Taraba, Niger, and Southern yam belts.',
    optimalConditions: '25–30°C, deep mounds or ridges, sturdy staking for foliage exposure.',
    diseases: [
      {
        name: 'Yam Anthracnose',
        pathogenType: 'Fungus (Colletotrichum gloeosporioides)',
        symptoms: [
          'Dark brown to black necrotic spots on leaves and vines',
          'Blackening and dieback of young shoots ("scorched" appearance)',
        ],
        causes: ['Heavy rain splash, unstaked trailing vines, infected seed yams'],
        prevention: [
          'Stake vines promptly so leaves dry quickly after rain',
          'Use healthy minisetts or clean seed yams',
        ],
        management: ['Remove severely blighted vine tips and rotate fields for 2–3 years'],
        pesticideSafetyNote: 'Consult extension officers before applying registered foliar protectants.',
      },
    ],
  },
  {
    id: 'plantain',
    name: 'Plantain',
    scientificName: 'Musa paradisiaca',
    category: 'Perennial Fruit & Staple',
    summary:
      'Key humid-forest staple providing year-round household food security and local market revenue.',
    optimalConditions: '26–30°C, organic-rich moist soil, windbreaks.',
    diseases: [
      {
        name: 'Black Sigatoka Leaf Spot',
        pathogenType: 'Fungus (Pseudocercospora fijiensis)',
        symptoms: [
          'Tiny reddish-brown specks on lower leaf surfaces turning into dark streaks',
          'Large dead leaf patches reducing bunch filling and ripening speed',
        ],
        causes: ['Warm wet climates and dense sucker overcrowding'],
        prevention: [
          'Maintain 1 mother, 1 follower, 1 sucker spacing per mat',
          'Plant tolerant plantain hybrids where available',
        ],
        management: [
          'De-leaf (cut and lay down) heavily spotted older leaves to cut spore spread',
          'Apply compost/mulch around mats to boost plant vigour',
        ],
        pesticideSafetyNote: 'Cultural de-leafing is the safest and most affordable first line for smallholders.',
      },
    ],
  },
  {
    id: 'banana',
    name: 'Banana',
    scientificName: 'Musa acuminata',
    category: 'Perennial Fruit',
    summary:
      'Widely grown fruit crop sharing many foliar and soil-borne threats with plantain.',
    optimalConditions: '26–30°C, well-drained loam rich in potassium and organic matter.',
    diseases: [
      {
        name: 'Sigatoka Leaf Streak & Panama Wilt Awareness',
        pathogenType: 'Fungal leaf spot / Fusarium soil pathogen',
        symptoms: [
          'Yellowing starting from older outer leaf margins progressing inward',
          'Dark necrotic streaks along leaf veins',
        ],
        causes: ['Infected suckers and waterlogged soils'],
        prevention: [
          'Source clean tissue-culture plantlets or pared, hot-water-treated suckers',
          'Clean machetes between mats',
        ],
        management: ['Isolate suspected wilt mats and request extension inspection before moving soil'],
        pesticideSafetyNote: 'Soil-borne wilt cannot be cured by foliar sprays; quarantine and clean planting material are critical.',
      },
    ],
  },
  {
    id: 'cowpea',
    name: 'Cowpea',
    scientificName: 'Vigna unguiculata',
    category: 'Legume Pulse',
    summary:
      'Protein-rich nitrogen-fixing legume vital in Northern Nigeria and intercropping systems.',
    optimalConditions: '25–35°C, well-drained sandy loam, moderate rainfall.',
    diseases: [
      {
        name: 'Cowpea Mosaic & Brown Blotch',
        pathogenType: 'Viral complexes / Fungal blotch (Colletotrichum)',
        symptoms: [
          'Light/dark green mosaic mottling and leaf puckering',
          'Purplish-brown sunken lesions on stems, leaves, and pods',
        ],
        causes: ['Aphid/beetle vectors and infected saved seeds'],
        prevention: [
          'Plant improved resistant cowpea varieties',
          'Select clean, unblemished seeds for planting',
        ],
        management: ['Remove early mosaic plants and avoid working wet fields'],
        pesticideSafetyNote: 'Observe strict safety intervals if any approved pod-pest control is used.',
      },
    ],
  },
  {
    id: 'rice',
    name: 'Rice',
    scientificName: 'Oryza sativa',
    category: 'Cereal Grain',
    summary:
      'Grown across upland, lowland fadama, and irrigated river-basin ecologies in Nigeria and West Africa.',
    optimalConditions: '22–32°C, managed water depth or moist upland soils.',
    diseases: [
      {
        name: 'Rice Blast',
        pathogenType: 'Fungus (Magnaporthe oryzae)',
        symptoms: [
          'Diamond- or spindle-shaped spots with grey-white centers and brown margins on leaves',
          'Neck rot causing empty white panicles if infection hits heading stage',
        ],
        causes: ['Excessive nitrogen fertilizer, prolonged leaf wetness, susceptible varieties'],
        prevention: [
          'Use blast-resistant FARO / NERICA varieties',
          'Split nitrogen fertilizer applications rather than applying all at once',
        ],
        management: [
          'Maintain steady shallow water in lowland paddies (drought stress worsens blast)',
          'Consult extension specialists early if diamond lesions appear before panicle initiation',
        ],
        pesticideSafetyNote: 'Only use approved products following label guidance; protect paddy fish and waterways.',
      },
    ],
  },
];

export const AGRICULTURAL_GUIDES: AgriculturalGuideItem[] = [
  {
    id: 'guide-cassava-mosaic',
    title: 'Preventing Cassava Mosaic Disease Through Clean Seed Systems',
    category: 'Crop diseases',
    crop: 'Cassava',
    introduction:
      'Cassava Mosaic Disease can severely reduce tuber yields when infected stakes are reused season after season. Early field scouting and clean stem selection protect harvests without expensive inputs.',
    keyPoints: [
      'Inspect mother plants before stem cutting harvest while leaves are still green.',
      'Select symptom-free stems from improved tolerant varieties.',
      'Rogue severely stunted plants within the first 8 weeks.',
    ],
    recommendations: [
      'Establish a small separate clean-stem nursery plot away from older cassava fields.',
      'Intercrop cassava with maize or cowpea to slow whitefly movement.',
      'Verify variety suitability with your state Agricultural Development Programme (ADP).',
    ],
    references: ['IITA Cassava Health Field Manual', 'Nigeria Federal Ministry of Agriculture Extension Briefs'],
    updatedAt: '2026-10-15',
  },
  {
    id: 'guide-ipm-smallholder',
    title: 'Integrated Pest Management (IPM) for Smallholder Vegetable Farms',
    category: 'Pest management',
    crop: 'Tomato & Pepper',
    introduction:
      'Integrated Pest Management combines cultural practices, biological allies, physical barriers, and cautious targeted action to protect tomato and pepper plots while keeping food safe.',
    keyPoints: [
      'Scout twice weekly under leaves for whiteflies, aphids, and caterpillars.',
      'Use yellow sticky traps and fine nursery nets before transplanting.',
      'Preserve natural predators like ladybird beetles and hoverflies.',
    ],
    recommendations: [
      'Avoid routine calendar spraying when pest counts are below threshold.',
      'Follow product labels strictly, wear protective gear, and respect pre-harvest waiting periods.',
    ],
    references: ['FAO Farmer Field School IPM Guidelines'],
    updatedAt: '2026-11-02',
  },
  {
    id: 'guide-soil-organic',
    title: 'Building Living Loam Soil with Compost and Legume Rotation',
    category: 'Soil health',
    crop: 'Maize & Cowpea',
    introduction:
      'Depleted soils weaken plant immunity and intensify disease losses. Combining cereal crops with nitrogen-fixing cowpea and composted crop residues restores structure and moisture retention.',
    keyPoints: [
      'Alternate maize or cassava with cowpea, groundnut, or soybean.',
      'Compost healthy crop residues instead of burning fields.',
      'Use organic mulch around tomato and pepper beds to shield soil from erosion.',
    ],
    recommendations: [
      'Test soil pH and nutrient needs through local extension labs where available.',
      'Apply well-cured manure or compost 2 weeks prior to planting.',
    ],
    references: ['West Africa Soil Fertility Consortium Notes'],
    updatedAt: '2026-09-28',
  },
  {
    id: 'guide-drip-irrigation',
    title: 'Root-Zone Watering to Cut Leaf Fungal Infections',
    category: 'Irrigation',
    crop: 'Tomato',
    introduction:
      'Overhead watering late in the afternoon leaves foliage damp overnight, creating ideal conditions for early and late blight fungi.',
    keyPoints: [
      'Irrigate early in the morning at the plant base so leaves remain dry.',
      'Check soil moisture 5 cm deep with your finger before watering.',
      'Ensure raised beds have drainage furrows during heavy rains.',
    ],
    recommendations: [
      'Use simple gravity drip kits or watering cans aimed under the canopy.',
      'Mulch ridges with dry grass to cut evaporation by up to 30%.',
    ],
    references: ['Dry-Season Vegetable Water Management Guide'],
    updatedAt: '2026-10-20',
  },
  {
    id: 'guide-climate-smart',
    title: 'Climate-Smart Planting Windows Under Variable West African Rains',
    category: 'Climate-smart agriculture',
    crop: 'Maize & Rice',
    introduction:
      'Shifting onset and cessation of seasonal rains require flexible variety selection, moisture conservation, and timely weather monitoring.',
    keyPoints: [
      'Wait for sustained planting rains before sowing non-irrigated maize.',
      'Use short-duration drought-tolerant varieties when onset is delayed.',
      'Monitor 7-day forecasts before fertilizer application.',
    ],
    recommendations: [
      'Combine AgroPulse weather advisories with local NiMet seasonal forecasts.',
      'Build tie-ridges in semi-arid zones to trap scarce rainfall.',
    ],
    references: ['NiMet Seasonal Climate Prediction Guidance'],
    updatedAt: '2026-11-12',
  },
  {
    id: 'guide-planting-yam',
    title: 'Yam Seedbed Preparation, Staking, and Spacing Best Practices',
    category: 'Planting guides',
    crop: 'Yam',
    introduction:
      'Proper mound height, healthy seed yam selection, and timely staking dramatically improve canopy sunlight interception and cut anthracnose risk.',
    keyPoints: [
      'Prepare deep loose mounds or ridges to support straight tuber expansion.',
      'Cut and cure minisetts properly before planting.',
      'Stake vines before they trail across wet soil.',
    ],
    recommendations: [
      'Place organic mulch cap on freshly planted mounds to protect setts from heat.',
      'Keep 1 m spacing between mounds for easy weeding and airflow.',
    ],
    references: ['NRCRI Umudike Yam Production Manual'],
    updatedAt: '2026-09-14',
  },
  {
    id: 'guide-harvest-cocoa',
    title: 'Timely Cocoa Pod Harvesting and Fermentation Hygiene',
    category: 'Harvesting',
    crop: 'Cocoa',
    introduction:
      'Harvesting ripe pods every 2–3 weeks improves bean quality and prevents Phytophthora black pod spores from multiplying on overripe pods.',
    keyPoints: [
      'Use sharp secateurs or harvesting hooks to avoid damaging flower cushions.',
      'Separate healthy pods from partially diseased pods before breaking.',
      'Ferment beans in clean wooden boxes or banana-leaf heaps for 5–6 days.',
    ],
    recommendations: [
      'Turn fermenting beans after 48 and 96 hours for uniform temperature.',
      'Keep pod husks away from healthy cocoa trunks.',
    ],
    references: ['Cocoa Research Institute of Nigeria (CRIN) Quality Guide'],
    updatedAt: '2026-10-04',
  },
  {
    id: 'guide-post-harvest',
    title: 'Hermetic Grain Storage and Mycotoxin Prevention',
    category: 'Post-harvest management',
    crop: 'Maize & Cowpea',
    introduction:
      'Drying grain thoroughly before storage prevents mould growth, aflatoxin contamination, and weevil loss without heavy chemical fumigation.',
    keyPoints: [
      'Dry maize and cowpea on clean tarpaulins off bare ground.',
      'Store dry grain in triple-layer hermetic bags (e.g., PICS bags) to suffocate weevils.',
      'Keep storage sacks on wooden pallets away from damp walls.',
    ],
    recommendations: [
      'Check moisture content before sealing hermetic bags.',
      'Sort out visibly mouldy cobs before shelling.',
    ],
    references: ['PICS Hermetic Storage Extension Materials'],
    updatedAt: '2026-11-05',
  },
  {
    id: 'guide-sustainable-agroforestry',
    title: 'Shade Management and Agroforestry for Long-Term Farm Resilience',
    category: 'Sustainable agriculture',
    crop: 'Cocoa & Plantain',
    introduction:
      'Balanced shade trees moderate extreme afternoon heat, harbour pollinators, and protect topsoil across perennial cocoa and plantain farms.',
    keyPoints: [
      'Maintain dappled canopy rather than deep unbroken shade.',
      'Combine young cocoa with temporary plantain shade during establishment.',
      'Protect beneficial nitrogen-fixing companion trees.',
    ],
    recommendations: [
      'Prune interlocking branches prior to peak rainy season to lower fungal humidity.',
      'Leave fallen leaves as natural forest-floor mulch.',
    ],
    references: ['World Agroforestry West Africa Technical Notes'],
    updatedAt: '2026-10-29',
  },
];


export const PRIORITY_CROP_NAMES = [
  'Cassava',
  'Maize',
  'Tomato',
  'Pepper',
  'Cocoa',
  'Yam',
  'Plantain',
  'Banana',
  'Cowpea',
  'Rice',
];
