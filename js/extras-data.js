/* AUTOVERSE – editable data for the extra features.
   Change anything here (PIN, branches, tax rates, accessory prices, Tamil text) without touching the logic. */

const CFG = {
  adminPin: "1224",                    // demo PIN for #admin. This is NOT real security (see README).
  phone: "+916381392753",              // used for click-to-call
  phoneText: "+91 63813 92753",
  fuelPrice: { Petrol: 100.8, Diesel: 92.4, CNG: 91.5 },   // ₹ per litre (CNG: per kg). Editable by the visitor.
  slots: ["10:00", "11:00", "12:00", "14:00", "15:00", "16:00", "17:00"],
  slotCapacity: 2,                     // test drives per slot per branch
  bookingDays: 30                      // how far ahead people can book
};

/* Approximate Tamil Nadu on-road charges. Update when rules change. */
const TAX = {
  rtoLow: 0.10, rtoHigh: 0.15,         // road tax: 10% up to ₹10 lakh, 15% above
  insLow: 0.035, insHigh: 0.03,        // comprehensive insurance as a share of ex-showroom
  reg: 1500, handling: 6000, fastag: 600,
  tcs: 0.01,                           // 1% TCS on cars above ₹10 lakh
  warranty: 0.025, kit: 15000
};

/* Branch hours are in minutes from midnight, Mon–Sat. Replace addresses/coordinates with your real ones. */
const BRANCHES = [
  { id: "anna", name: "AUTOVERSE Anna Nagar", tag: "Showroom + Service", addr: "12 Velocity Avenue, Anna Nagar, Chennai 600040", lat: 13.0850, lng: 80.2101, phone: CFG.phone, sales: [570, 1140], service: [480, 1080] },
  { id: "tnagar", name: "AUTOVERSE T. Nagar", tag: "Showroom", addr: "45 Usman Road, T. Nagar, Chennai 600017", lat: 13.0418, lng: 80.2341, phone: CFG.phone, sales: [570, 1140], service: null },
  { id: "omr", name: "AUTOVERSE OMR Sholinganallur", tag: "Showroom + Service", addr: "88 Rajiv Gandhi Salai (OMR), Sholinganallur, Chennai 600119", lat: 12.9010, lng: 80.2279, phone: CFG.phone, sales: [570, 1140], service: [480, 1080] },
  { id: "velachery", name: "AUTOVERSE Velachery Service Centre", tag: "Service centre", addr: "7 Taramani Link Road, Velachery, Chennai 600042", lat: 12.9791, lng: 80.2209, phone: CFG.phone, sales: null, service: [480, 1080] }
];

const ACCESSORIES = [
  { id: "a1", cat: "Interior", name: "All-weather floor mats", price: 2500, desc: "Custom-fit, easy to wash." },
  { id: "a2", cat: "Interior", name: "Leatherette seat covers", price: 6500, desc: "Full set, model-specific fit." },
  { id: "a3", cat: "Interior", name: "Air purifier", price: 3800, desc: "Compact, cup-holder size." },
  { id: "a4", cat: "Interior", name: "Wireless phone charger", price: 2200, desc: "15 W fast charging pad." },
  { id: "a5", cat: "Electronics", name: "Dash camera (front + rear)", price: 5500, desc: "1080p with night mode." },
  { id: "a6", cat: "Electronics", name: "Reverse parking sensors", price: 3000, desc: "4-sensor kit with buzzer." },
  { id: "a7", cat: "Electronics", name: "Android Auto / CarPlay head unit", price: 15000, desc: "9-inch touchscreen." },
  { id: "a8", cat: "Electronics", name: "Tyre inflator (12 V)", price: 2500, desc: "Digital, auto cut-off." },
  { id: "a9", cat: "Exterior", name: "Mud flaps (set of 4)", price: 1200, desc: "Flexible, model-specific." },
  { id: "a10", cat: "Exterior", name: "Waterproof car cover", price: 1800, desc: "UV and dust protection." },
  { id: "a11", cat: "Exterior", name: "Roof carrier", price: 9000, desc: "Rack with 50 kg load rating." },
  { id: "a12", cat: "Exterior", name: "Ceramic coating", price: 18000, desc: "Long-lasting gloss and protection." },
  { id: "s1", cat: "Service", name: "Basic periodic service", price: 3500, desc: "Oil, filters and 30-point check." },
  { id: "s2", cat: "Service", name: "Standard service", price: 6500, desc: "Basic + brake, coolant and fluids." },
  { id: "s3", cat: "Service", name: "Comprehensive service", price: 9500, desc: "Standard + alignment and detailing." },
  { id: "s4", cat: "Service", name: "AC service", price: 2800, desc: "Gas top-up, vent clean, cabin filter." },
  { id: "s5", cat: "Service", name: "Wheel alignment & balancing", price: 1200, desc: "Computerised, 4 wheels." },
  { id: "s6", cat: "Service", name: "Underbody anti-rust coating", price: 4500, desc: "Useful for coastal Chennai roads." }
];

const TRIMS = {
  Tata: ["Smart", "Pure", "Creative", "Fearless"],
  Hyundai: ["E", "S", "SX", "SX (O)"],
  BMW: ["Sport", "Luxury Line", "M Sport"],
  Mahindra: ["MX", "AX3", "AX5", "AX7"],
  Audi: ["Premium", "Premium Plus", "Technology"],
  Kia: ["HTE", "HTK+", "HTX", "GTX"]
};
const TRIM_GENERIC = ["Dual airbags and ABS", "Power windows and central locking", "Alloy wheels and automatic climate control", "Connected-car app and wireless charging (where offered)"];

const COLORS = { red: "#c4161c", blue: "#1f4fbf", black: "#111111", white: "#f2f2f2", silver: "#b8bcc2", grey: "#6b7076", gray: "#6b7076", green: "#1f7a4a", yellow: "#f2c400", orange: "#e4500f", brown: "#6b4a32" };

/* Tamil text. Matches whole text on the page exactly. Please have a Tamil speaker review before launch. */
const TA = {
  "Home": "முகப்பு", "Cars": "கார்கள்", "Showroom": "ஷோரூம்", "Compare": "ஒப்பிடு", "About": "எங்களைப் பற்றி", "Contact": "தொடர்பு",
  "Find my car": "எனக்கான கார்", "Dealers": "கிளைகள்", "Shop": "துணைப்பொருட்கள்",
  "Showroom open Mon–Sat · 9:30 am – 7:00 pm": "ஷோரூம் திங்கள்–சனி · காலை 9:30 – மாலை 7:00",
  "Book a test drive": "டெஸ்ட் டிரைவ் பதிவு", "View details": "விவரங்கள் பார்க்க", "Search cars": "கார்களைத் தேடு",
  "Brand": "பிராண்ட்", "Body type": "வாகன வகை", "Fuel": "எரிபொருள்", "Max price": "அதிகபட்ச விலை", "All": "அனைத்தும்",
  "Browse by brand": "பிராண்ட் வாரியாகப் பாருங்கள்", "Featured cars": "சிறப்பு கார்கள்", "Why buy from AUTOVERSE": "AUTOVERSE-இல் ஏன் வாங்க வேண்டும்",
  "Clear pricing": "தெளிவான விலை", "Test drive at your pace": "உங்கள் வசதிக்கேற்ற டெஸ்ட் டிரைவ்", "Finance support": "நிதி உதவி", "Service & warranty": "சேவை மற்றும் உத்தரவாதம்",
  "Plan your finance": "உங்கள் நிதியைத் திட்டமிடுங்கள்", "EMI calculator": "EMI கணிப்பான்", "Car price (₹)": "கார் விலை (₹)",
  "Down payment:": "முன்பணம்:", "Interest rate:": "வட்டி விகிதம்:", "Tenure:": "கால அளவு:", "Estimated monthly EMI": "மாதத் தவணை (மதிப்பீடு)",
  "Loan amount:": "கடன் தொகை:", "Total interest:": "மொத்த வட்டி:", "What customers say": "வாடிக்கையாளர்கள் கருத்து",
  "Specifications": "விவரக்குறிப்புகள்", "Key features": "முக்கிய அம்சங்கள்", "Finance": "நிதி", "Add to compare": "ஒப்பிட சேர்", "Compare": "ஒப்பிடு",
  "All cars": "அனைத்து கார்கள்", "Search": "தேடல்", "Sort by": "வரிசைப்படுத்து", "Clear filters": "வடிகட்டிகளை நீக்கு",
  "Full name": "முழு பெயர்", "Email": "மின்னஞ்சல்", "Phone": "தொலைபேசி", "Car": "கார்", "Message": "செய்தி", "Send request": "கோரிக்கையை அனுப்பு",
  "About AUTOVERSE Motors": "AUTOVERSE Motors பற்றி", "Our story": "எங்கள் கதை", "Our promise": "எங்கள் உறுதி", "After-sales care": "விற்பனைக்குப் பின் சேவை",
  "Explore": "ஆராயுங்கள்", "Company": "நிறுவனம்", "Visit us": "எங்களைச் சந்தியுங்கள்", "About us": "எங்களைப் பற்றி",
  /* new features */
  "Save": "சேமி", "Saved": "சேமிக்கப்பட்டது", "Wishlist": "விருப்பப் பட்டியல்", "Recently viewed": "சமீபத்தில் பார்த்தவை",
  "Choose a variant": "வேரியண்ட்டைத் தேர்வு செய்யுங்கள்", "Engine": "இன்ஜின்", "Transmission": "டிரான்ஸ்மிஷன்", "Price (approx.)": "விலை (தோராயம்)",
  "On-road price in Tamil Nadu": "தமிழ்நாட்டில் ஆன்-ரோடு விலை", "Ex-showroom price": "எக்ஸ்-ஷோரூம் விலை", "Estimated on-road price": "மதிப்பிடப்பட்ட ஆன்-ரோடு விலை",
  "Fuel cost calculator": "எரிபொருள் செலவு கணிப்பான்", "Distance per day (km)": "தினசரி தூரம் (கி.மீ)", "Days driven per month": "மாதத்தில் ஓட்டும் நாட்கள்",
  "Reviews & ratings": "மதிப்புரைகள் & மதிப்பீடுகள்", "Write a review": "மதிப்புரை எழுதுங்கள்", "Your name": "உங்கள் பெயர்", "Your review": "உங்கள் மதிப்புரை", "Submit review": "சமர்ப்பி",
  "Book a test drive": "டெஸ்ட் டிரைவ் பதிவு", "Branch": "கிளை", "Date": "தேதி", "Time slot": "நேரம்", "Confirm booking": "பதிவை உறுதி செய்",
  "Booking confirmed": "பதிவு உறுதியானது", "Find my perfect car": "எனக்குப் பொருத்தமான கார்", "Your budget": "உங்கள் பட்ஜெட்", "Seats needed": "தேவையான இருக்கைகள்",
  "Show my matches": "பொருத்தங்களைக் காட்டு", "Our branches in Chennai": "சென்னையில் எங்கள் கிளைகள்", "Call": "அழைக்க", "Directions": "வழிகாட்டி",
  "Accessories & service": "துணைப்பொருட்கள் & சேவை", "Add to enquiry": "விசாரணையில் சேர்", "Remove": "நீக்கு", "Your enquiry": "உங்கள் விசாரணை", "Send enquiry": "விசாரணையை அனுப்பு",
  "Scan to open this car": "இந்த காரைத் திறக்க ஸ்கேன் செய்யுங்கள்", "3D & AR view": "3D & AR பார்வை", "Ask Max": "Max-இடம் கேளுங்கள்", "Send": "அனுப்பு",
  "Admin": "நிர்வாகம்", "Tools": "கருவிகள்", "Best": "சிறந்தது", "Skip to content": "உள்ளடக்கத்திற்குச் செல்"
};
const TA_ATTR = {
  "Car name…": "கார் பெயர்…", "Ask about cars, prices, test drives…": "கார்கள், விலை, டெஸ்ட் டிரைவ் பற்றிக் கேளுங்கள்…"
};
