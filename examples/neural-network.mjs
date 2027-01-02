// A real, trained network: 64 pixels, 16 + 16 sigmoid neurons, 10 outputs. Everything lit here is computed below.
// Trained on the 3,823 training digits of UCI "Optical Recognition of Handwritten Digits" (Alpaydin & Kaynak, CC BY 4.0).
// With the rounded weights in this file it reads 1,718 of the 1,797 test digits right. The ten digits below are from that test set.
import { mix } from '../engine/kit.mjs';
// One character per weight, a row per neuron, its bias last. Value = (place in the alphabet - 43) * step.
const abc = Array.from({ length: 91 }, (_, i) => String.fromCharCode(35 + i))
  .filter(c => !"'`\\$".includes(c))
  .join('');
const net = [
  [
    64,
    0.0462,
    'PLMKVSRTMTITXLUSPIAW]GEPPTEVWMSPPX^R_ZPPPcNonC=OPYKQG46LPOJ:=>>OLPYSUbjbOUikdifEPPYN6HjZRPBA@IULPPMJK=;LPPKF:9QSPPVPLZ_QPPSOaR?PLW' +
      'PSNIHJYUPPSYUJ[UPLJ2@MZOPL;-K?HPPSLHYPLPPFfeDJMQQGGjaXOTPWZUXb_PRPN[CMHTXPQKWVDQUPNC=DYNOPRDVKUxPPVaIVWuPPf[d]NGNPeVYJNBMPKN63GKS^' +
      'PNdZWW_VPWciTOQVPGJEDPIQPRTJMWSPP[OONScPPI#4CSXQPGNNBDJOPQXWGAGFZPY?QYLCLVZWEESOOPQ@8EUYPPNAWZ7EPPNRjXGJPPMkEN_jROIXGH]SPPRO^QCCFS' +
      'PRVPQOHENZTHbVZOPR:?eneQPM<I[YTPPJHQXeVPPK/8ZWYPPOCBCTROPSVACSCLGPLGBODBPPDBKQEANPCFDBEKOPUS>9CXPPbbK<UfPPYqYGdaQQOXZdeRRPNBFWZLLK' +
      'PRFKPNIIPHC?ONMLPPL]aEQOPHETRK<PPGENNT?PPOfYSLUQPZa[cdbQPUTP]fdUGPNRHEJV[PGLR>FORPVhdA7<MP^c]JITPPRPHJBWPPS^aNMNPPOWZ_TOQPMSZVPTQX' +
      'PJNRC9CFPPQGBOZIPPqeZw[QPTfRCh]PPTXEFRQPPXE6HUJOPKQIC>UOPIEDSNHJPPMTPUf[QNKFYWNLRPMMgX.?OPMUMOE=PPPKVFVQPP;4KROaQPCHO]TQOPTWSVWGKG' +
      'PNEP><@LOKECISSIPZb_XiYNPUNKLYWPPLODOKEPPZtkWIBOPQSVaQTRPLINZX^[HPW]ZLX_OQacTTZYRPWKQZ^[SPDJVYU<PPGJ_]C6PPHAPMHCOPQNUCMGOPUedCEUTN' +
      'PQETK:=FPRKAKLYOPUGQcgaQPOGbgKQPPLN_gcMPPTFG_XTOPPIGDUKMPQKBRPAMJPIELObRRPKAD9XWPPYga@CLPPLafTUEPPM]l]]CPPYWTiWRPNPP:IC]PPD?FOLMTP',
  ],
  [
    16,
    0.0758,
    'bj=h]G>S;VcCKNDYOc;QT[:ZPRXKqICGdN<QL#DTU;lKM^UcOWShD@aC=_BRC^C_X^WTVFagUadVOB7O?N[FKCrKS^k?IFNOE>aNJQ;Y^NNk@EVY8TCYGSM:]]PDX0RUgJG_P8UQRCST^HIiDdW^P:HTPPb?FbIA[A^nONEFVLOfaPjEZWHENYDXH1WTGd_6KNXYQQ:rIQPXQdGDJIX1dEA^LlHMRY@=SW]^KOLL^@M_rSCVh@eOTjOOVZEKF;WCHBEI_ZgOJlDX@i[O',
  ],
  [
    16,
    0.0835,
    'f<7EIXD^bc^a64a]O>nmiH%AGJ@Cbm[@HQ=BaEOQ]fDAfk_#b4R.JdAmXc8K:_1Uc_UR_d.bR<;Ii[?]1a>cUciS.BU]Z_i[+ZPY4G6U[4SA]beN:a.V^eRfT%buYNBH<bNVYE:U[4VT@hfn6M0ZXX.[P_B[e8Z4.?ib<VRWgM',
  ],
];
// 8 x 8 pixels each, 0 to g (16), from the top left.
const digits = [
  '002e910001ccb80004e10d3008d00a6005g1089000g00b9000dbaf40003fg500',
  '006a8300006gg900009gg600007gga0000bgg800007gg90000agg6000049cb20',
  '01cg50000bggd0000765e2000000c3000004d000001d500000aga84000dfgc70',
  '00cggd1004f9cg200020bf00000cg4000008gd1000006g6000466g6000cgg900',
  '0007g200000fb00000be650004g7ed200agdgga008fega100009g1000009f100',
  '019ggf3008gc883006g9300008ggg4000364db0000008d000058fa0000bgb100',
  '001d7000007e200000d5000000g3000003gacc3003gb59c001db4db0001cgb20',
  '003gcc7000cddg6000206e000014da10009ggg80004cc710000e6000004g2000',
  '003dd30002eccb0004g85f3001deg70000bgd10001gcde1000dd9g70003dga10',
  '004dd40000gaa80000e76b00006ffg2000000b500000079001446ca0016bfc10',
];

const sigmoid = z => 1 / (1 + Math.exp(-z));
const layers = net.map(([n, step, code]) => {
  const w = [...code].map(c => (abc.indexOf(c) - 43) * step);
  return Array.from({ length: w.length / (n + 1) }, (_, i) => w.slice(i * (n + 1), (i + 1) * (n + 1)));
});
/** The activations of all four layers for one digit. */
export function run(digit) {
  const acts = [[...digits[digit]].map(c => parseInt(c, 17) / 16)];
  layers.forEach((rows, l) => {
    const z = rows.map(r => acts[l].reduce((s, a, j) => s + a * r[j], r.at(-1)));
    const e = z.map(v => Math.exp(v - Math.max(...z))),
      sum = e.reduce((a, b) => a + b);
    acts.push(l < 2 ? z.map(sigmoid) : e.map(v => v / sum));
  });
  return acts;
}

export const vars = {
  signal: { min: 0, max: 3, step: 0.05, value: 3, label: 'Send the signal', unit: ' layers' },
  digit: { min: 0, max: 9, step: 1, value: 3, label: 'Handwritten digit' },
};
const clamp = v => Math.max(0, Math.min(1, v));
const sheet = (x, n, gap) =>
  Array.from({ length: n * n }, (_, i) => [x, ((n - 1) / 2 - (i % n)) * gap, ((n - 1) / 2 - Math.floor(i / n)) * gap]);
const at = [
  sheet(0, 8, 11),
  sheet(150, 4, 25),
  sheet(270, 4, 25),
  Array.from({ length: 10 }, (_, i) => [380, 0, (4.5 - i) * 13]),
];

export default (d, { signal, digit }) => {
  digit = Math.round(digit);
  const acts = run(digit),
    best = acts[3].indexOf(Math.max(...acts[3]));
  d.setup({
    message: 'Each layer turns the pattern before it into a new pattern, until one of ten outputs lights up.',
  });
  d.title('A neural network turns a pattern into an answer, layer by layer');
  const lit = a => mix(d.c.soft, d.meta.theme === 'dark' ? '#ffb01f' : '#ff9d00', a),
    faint = mix(d.c.bg, d.c.mute, 0.35);
  const s = d.scene3({ yaw: 46, pitch: 12, fit: [20, 90, 1060, 490] }, s => {
    // The 40 strongest pushes into each layer (weight times activation), as far as the signal has got.
    layers.forEach((rows, l) => {
      const t = clamp(signal - l);
      if (!t) return;
      const push = rows
        .flatMap((r, j) => acts[l].map((a, i) => [a * r[i], i, j]))
        .sort((p, q) => Math.abs(q[0]) - Math.abs(p[0]))
        .slice(0, 40);
      for (const [v, i, j] of push) {
        const p = [at[l][i][0] + 3, ...at[l][i].slice(1)],
          q = at[l + 1][j];
        s.line([p, p.map((c, k) => c + (q[k] - c) * t)], {
          color: v > 0 ? 'blue' : 'red',
          width: 0.8 + 2 * Math.abs(v / push[0][0]),
          roughness: 0.3,
        });
      }
    });
    at.forEach((points, l) =>
      points.forEach(([x, y, z], i) => {
        const a = acts[l][i] * clamp((signal - l) / 0.15 + 1),
          o = { name: `${['pixel', 'first', 'second', 'output'][l]} ${i}`, fill: lit(a), width: 1.2 };
        if (!l) s.box(x - 2, y - 5, z - 5, 4, 10, 10, o);
        else {
          const r = l < 3 ? 8 : 5.6;
          s.surf(
            (u, v) => [x + r * Math.cos(u) * Math.cos(v), y + r * Math.sin(u) * Math.cos(v), z + r * Math.sin(v)],
            { ...o, solid: true, u: [0, 2 * Math.PI, 18], v: [-Math.PI / 2, Math.PI / 2, 9] },
          );
        }
        if (l === 3)
          s.tag([x + 14, 0, z], String(i), {
            size: i === best && signal === 3 ? 30 : 19,
            color: i === best && signal === 3 ? 'yellow' : 'mute',
          });
      }),
    );
    ['64 pixels', '16 neurons', '16 neurons', '10 outputs'].forEach((words, l) =>
      s.tag([at[l][0][0], 0, [-60, -58, -58, -72][l]], words, { color: 'mute' }),
    );
    if (signal === 3) s.tag([440, 0, 0], String(best), { size: 110, color: 'yellow' });
  });
  // Every connection, very thin and behind everything else. One zigzag loop through a pair of neurons
  // draws both of their fans, each line once: 21 loops hold all 1,440 lines.
  const page = at.map(l => l.map(p => s.p(...p).slice(0, 2))),
    top = d.els.length;
  for (let l = 0; l < 3; l++)
    for (let j = 0; j < page[l + 1].length; j += 2)
      d.line([...page[l].flatMap((p, i) => [p, page[l + 1][j + (i % 2)]]), page[l][0]], {
        width: 0.4,
        color: faint,
        roughness: 0,
      });
  d.els.unshift(...d.els.splice(top));
  d.notes([
    {
      head: 'A neuron adds up',
      tex: 'a = \\sigma(w_1a_1 + w_2a_2 + \\cdots + b)',
      text: 'Orange means active, from 0 to 1. Blue lines push a neuron up, red lines hold it down.',
      color: 'yellow',
    },
    {
      head: 'Nobody wrote the rules',
      text: 'All 1,440 lines are weights learned from 3,823 handwritten digits. The 40 strongest pushes into each layer stand out.',
      color: 'blue',
    },
    {
      head: 'The brightest output wins',
      text: `Output ${best} gets ${(100 * acts[3][best]).toFixed(1)} % here. On 1,797 new digits the net was right 95.6 % of the time.`,
    },
  ]);
};
