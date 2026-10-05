import { Apple, Banana, Fish, Egg, Carrot, Cherry, CupSoda, Coffee, GlassWater, Milk, Beef, Drumstick, Sandwich, Croissant, Soup, Utensils, BookOpen, Notebook, Pencil, Pen, Smartphone, Laptop, Tv, DoorOpen, Bed, Armchair, Lamp, KeyRound, Shirt, ShoppingBag, Gift, Bus, Car, Bike, Train, Plane, School, Hospital, Building2, Map as MapIcon, Mountain, Flower2, TreePine, CloudRain, Cloud, Snowflake, Sun, Moon, Heart, Smile, Frown, ThumbsUp, ThumbsDown, Clock, Camera, Music, Mail, Phone, Wallet, Ticket, Dog, Cat, ArrowLeft, ArrowRight, ArrowUp } from 'lucide-react';

const groups = [
 ['hello','greeting','hello','hi','welcome','مرحبا','أهلا','أهلا بك'],
 ['bye','farewell','bye','goodbye','إلى اللقاء','مع السلامة'],
 ['morning','good morning','morning','الصباح','صباح الخير'],
 ['afternoon','day','afternoon','بعد الظهر'],
 ['evening','good evening','evening','المساء','مساء الخير'],
 ['good','good','good','جيد'],
 ['night','night','night','الليل','الليلة'],
 ['happy',Smile,'happy','glad','سعيد','مسرور'],
 ['sad',Frown,'sad','حزين'],
 ['apple',Apple,'apple','تفاحة'],
 ['banana',Banana,'banana','موزة'],
 ['fish',Fish,'fish','سمك'],
 ['egg',Egg,'egg','بيضة'],
 ['carrot',Carrot,'carrot','جزر'],
 ['bread',Croissant,'bread','خبز'],
 ['meat',Beef,'meat','لحم'],
 ['chicken',Drumstick,'chicken','دجاج'],
 ['food',Utensils,'food','meal','طعام','وجبة'],
 ['water',GlassWater,'water','ماء'],
 ['milk',Milk,'milk','حليب'],
 ['coffee',Coffee,'coffee','قهوة'],
 ['tea',Coffee,'tea','شاي'],
 ['juice',CupSoda,'juice','عصير'],
 ['cup',Coffee,'cup','mug','كوب','كوب كبير'],
 ['book',BookOpen,'book','كتاب'],
 ['notebook',Notebook,'notebook','دفتر'],
 ['pencil',Pencil,'pencil','قلم رصاص'],
 ['pen',Pen,'pen','قلم'],
 ['phone',Smartphone,'phone','هاتف'],
 ['computer',Laptop,'computer','حاسوب'],
 ['tv',Tv,'tv','تلفاز'],
 ['door',DoorOpen,'door','باب'],
 ['bed',Bed,'bed','سرير'],
 ['sofa',Armchair,'sofa','أريكة'],
 ['lamp',Lamp,'lamp','مصباح'],
 ['key',KeyRound,'key','مفتاح'],
 ['shirt',Shirt,'shirt','قميص'],
 ['bag',ShoppingBag,'bag','حقيبة'],
 ['gift',Gift,'gift','هدية'],
 ['bus',Bus,'bus','حافلة'],
 ['car',Car,'car','سيارة'],
 ['bike',Bike,'bike','دراجة'],
 ['train',Train,'train','قطار'],
 ['plane',Plane,'plane','طائرة'],
 ['school',School,'school','مدرسة'],
 ['hospital',Hospital,'hospital','مستشفى'],
 ['building',Building2,'building','مبنى'],
 ['map',MapIcon,'map','خريطة'],
 ['mountain',Mountain,'mountain','جبل'],
 ['plant',Flower2,'plant','نبتة'],
 ['garden',TreePine,'garden','حديقة'],
 ['rainy',CloudRain,'rainy','ماطر'],
 ['cloudy',Cloud,'cloudy','غائم'],
 ['snow',Snowflake,'snow','ثلج'],
 ['sunny',Sun,'sunny','مشمس'],
 ['love',Heart,'love','يحب كثيرا'],
 ['clock',Clock,'clock','ساعة حائط'],
 ['photo',Camera,'photo','صورة فوتوغرافية'],
 ['music',Music,'music','موسيقى'],
 ['email',Mail,'email','بريد إلكتروني'],
 ['call',Phone,'call','يتصل'],
 ['money',Wallet,'money','مال'],
 ['ticket',Ticket,'ticket','تذكرة'],
 ['dog',Dog,'dog','كلب'],
 ['cat',Cat,'cat','قطة'],
 ['left',ArrowLeft,'left','يسار'],
 ['right',ArrowRight,'right','يمين'],
 ['straight',ArrowUp,'straight','مباشرة (إلى الأمام)'],
];
export const normalizeVisualWord = text => String(text || '').normalize('NFC').replace(/[\u064B-\u065F\u0670\u0640]/g, '').trim().toLowerCase();
const dictionary = new Map();
for (const [id, art, ...aliases] of groups) for (const alias of aliases) dictionary.set(normalizeVisualWord(alias), { id, art });
const colors = {red:'#db6b67',blue:'#72a5ce',green:'#70a887',yellow:'#edcb6c',black:'#394641',white:'#ffffff',brown:'#ad7c58',gray:'#a2aaa6'};
for (const [en, ar] of [['red','أحمر'],['blue','أزرق'],['green','أخضر'],['yellow','أصفر'],['black','أسود'],['white','أبيض'],['brown','بني'],['gray','رمادي']]) for (const word of [en,ar]) dictionary.set(normalizeVisualWord(word),{id:'color',color:colors[en]});
export function optionVisual(text) { return dictionary.get(normalizeVisualWord(text)) || null; }

function Greeting({ leaving = false }) {
 if (leaving) return <svg viewBox="0 0 140 100" aria-hidden="true"><ellipse cx="71" cy="91" rx="50" ry="5" fill="#c9dfd5"/><rect x="90" y="10" width="32" height="80" rx="3" fill="#96bbaa"/><path d="M93 14h25v73H93z" fill="#e3f0e7"/><path d="M94 15l15 7v59l-15 5z" fill="#719b83"/><circle cx="104" cy="52" r="2" fill="#f4d58c"/><circle cx="61" cy="28" r="12" fill="#dfaa83"/><path d="M50 26q-1-17 12-15 10 1 11 15-9-1-15-6z" fill="#514a43"/><path d="M62 43l10 25" stroke="#dc9b74" strokeWidth="18" strokeLinecap="round"/><path d="M68 65l-15 23m20-19 13 18" fill="none" stroke="#365f55" strokeWidth="7" strokeLinecap="round"/><path d="M65 47l16 9 10-7M55 46l-10 17" fill="none" stroke="#dfaa83" strokeWidth="6" strokeLinecap="round"/><path d="M18 42h24m-7-7 7 7-7 7" fill="none" stroke="#9b7151" strokeWidth="3" strokeLinecap="round"/><path d="M17 69h17" stroke="#a2bdaf" strokeWidth="3" strokeLinecap="round"/></svg>;
 return <svg viewBox="0 0 140 100" aria-hidden="true"><ellipse cx="70" cy="91" rx="42" ry="5" fill="#c9dfd5"/><path d="M48 80v10M69 80v10" stroke="#365f55" strokeWidth="8" strokeLinecap="round"/><rect x="37" y="47" width="42" height="37" rx="14" fill={leaving?'#dc9b74':'#67a58e'}/><circle cx="58" cy="31" r="17" fill="#dfaa83"/><path d="M42 29q-3-21 16-20 16 1 17 20-10-3-15-9-7 9-18 9" fill="#4f4a43"/><path d="M52 35q6 5 12 0" fill="none" stroke="#765044" strokeWidth="2.5" strokeLinecap="round"/><path d="M78 54l16-20v-12" fill="none" stroke="#dfaa83" strokeWidth="9" strokeLinecap="round"/><path d="M34 55l-8 17" stroke="#dfaa83" strokeWidth="9" strokeLinecap="round"/><path d="M106 20q9 8 1 18M115 14q14 14 1 29" fill="none" stroke="#79a98f" strokeWidth="3" strokeLinecap="round"/>{leaving && <path d="M10 31h21m-7-7 7 7-7 7" fill="none" stroke="#9b7151" strokeWidth="3" strokeLinecap="round"/>}</svg>;
}
function Daytime({ evening = false, night = false, afternoon = false }) {
 return <svg viewBox="0 0 140 100" aria-hidden="true"><rect x="14" y="9" width="112" height="80" rx="16" fill={night?'#465c77':evening?'#f4ddcf':'#eaf4e6'}/>{night?<><path d="M82 23a23 23 0 1 0 23 32A24 24 0 0 1 82 23" fill="#f6df9a"/><circle cx="39" cy="25" r="2" fill="white"/><circle cx="102" cy="26" r="2" fill="white"/></>:<><circle cx="70" cy={evening?65:afternoon?33:43} r="21" fill="#ecc66d"/><path d={evening?'M34 65h72':'M70 14v7M70 65v7M40 43h7M93 43h7M49 22l5 5M87 22l-5 5'} stroke="#ddb05b" strokeWidth="3" strokeLinecap="round"/></>}<path d="M14 74q31-18 57-1t55-3v19H14z" fill={night?'#365448':'#80ad91'}/><path d="M14 83q35-10 57-1t55-2v9H14z" fill={night?'#294339':'#5b9175'}/></svg>;
}
export function OptionIllustration({ visual }) {
 if (!visual) return null;
 const Icon = typeof visual.art === 'function' || typeof visual.art === 'object' ? visual.art : null;
 return <span className="option-picture" aria-hidden="true">
 {visual.id==='hello'?<Greeting/>:visual.id==='bye'?<Greeting leaving/>:
 visual.id==='afternoon'?<Daytime afternoon/>:visual.id==='morning'?<Daytime/>:visual.id==='evening'?<Daytime evening/>:visual.id==='night'?<Daytime night/>:
 visual.id==='good'?<ThumbsUp size={52} strokeWidth={1.8} fill="#bad8c2"/>:
 visual.id==='color'?<svg viewBox="0 0 140 100"><path d="M45 23h50l13 53-25 11H57L32 76z" fill={visual.color} stroke="#81968a" strokeWidth="2"/></svg>:
 Icon?<Icon size={52} strokeWidth={1.65}/>:null}
 </span>;
}
