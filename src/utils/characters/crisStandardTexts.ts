const FINGERPRINTS = `
102ua9u 1059fxy 106j34z 1071bx7 107txgk 10dr8r7 10fib9m 10g8c3a 10p49ta 10pyg44 10tmm4c
10v3oda 10xxewd 10zhldt 1125inb 113q6od 114331j 1160m24 116gio7 11c7iww 11cfi8c 11e7o5w
11iiv 11mdb88 11pfoz5 11pm4d5 11sfwrg 11x08yd 11ym3kk 1206p08 122rrnm 125gj9y 12km0ul
12lpvk8 12n2j9p 12np0bk 12o53zx 12q7xnf 12sbmww 12xvh2s 135hynx 138nudb 13btozy 13c5jz6
13da1gb 13dkaov 13dl3g6 13gtp6u 13okom3 13q2rob 13qqof 13shi69 13u76e9 13uufyo 13w57ko
13wqezg 13xul8n 13y0ydl 13yqwo9 145bg5x 148v9yx 149d1d4 149tbz0 14h7kr9 14o1fi7 14qwk4o
14x427h 150pwd9 15410m9 1565yfx 156nkyo 15f2xm8 15hd54m 15itd39 15l1te9 15r6wdb 15rbp0m
15wx9pr 160mcfd 164gcp3 1655ts5 165yj21 169afjf 16ckuw1 16cy9fa 16dawlj 16ec38y 16nquvi
16phgbn 16t2eze 16v727 16vq6kl 16xdpt9 16y1vvg 172elsj 1773yz2 17akfu6 17g912z 17mlxpi
17pi248 17sgkho 17ufmgm 17xkn68 183o20e 184e6md 184xx59 18786t3 187yjw1 18cac2k 18drpf
18eh1kz 18ijbz6 18lkttv 18mqeto 18nw3bl 18uk8cs 18yctup 191rju1 19fjz78 19g7xlm 19kb378
19q3efb 19qzbfi 19x7urk 19yjhj6 1a2lw60 1a2yhko 1a6hlpz 1a8elbi 1a9xuwz 1abw8kb 1af7u6c
1ag8lnb 1akb752 1ao51b7 1aq4iun 1awf5yg 1axbzv9 1axhese 1axxqbq 1b5zvg1 1b85nso 1bcb662
1bcecw4 1beoid3 1bff4q 1bhyz2q 1bwqtog 1c0jjop 1c7hcpv 1c9g9u6 1cj1tan 1cntr85 1csz7pv
1cu0675 1d191ox 1d2q1zq 1d2uh73 1d6x00p 1d74zw4 1ddie02 1der58r 1dhuci9 1di0c62 1dkziqm
1dldhdn 1dms6oe 1drh52s 1e2tq5x 1ejaw71 1ejwsu9 1emo39m 1ergck7 1eteio6 1etlzap 1ewin2j
1eyko7u 1ezxwm 1f0m6bd 1fdci6d 1fdkil8 1flv9qa 1fm4hiu 1fm9hcx 1fomdmy 1fpej78 1fs9ge1
1ftcj4r 1fvdlzv 1fyqx75 1g0bjnh 1g40t9g 1g5u6u9 1ge3keg 1geld7o 1gkiczp 1gl7iik 1gn5bv9
1gqw6fm 1gr4dk7 1guan98 1gvmciz 1gy6gc4 1h0utxd 1h18txd 1h4uvby 1h66ik5 1h6bwnm 1h8q7ip
1h9xtzw 1he6h3s 1hexx3h 1hi4co3 1hm1xal 1hmdcx8 1hmrpgy 1hnpqrn 1hwnnkh 1i0f6mu 1i28tuv
1i4n8s0 1i5aia4 1i9u9qz 1icq80x 1ik4gtl 1insde4 1isqi1i 1itisk4 1ivwvu4 1iwbagq 1ix6xle
1iz5abz 1j513wl 1j6jnju 1jefogn 1jfapfb 1jfzgn5 1jh47ly 1jj5ziw 1jt1hbk 1jtm87t 1jvmx0v
1k0i97i 1k22o52 1k2q6ke 1k8bhkc 1kazo9i 1kb14bh 1kdmvjg 1kf6vcd 1kgx42z 1kh4h18 1kinsfg
1kouiat 1kut8qk 1kv1z98 1kw18k2 1l22s3d 1l398tq 1l6uzq8 1l81hzy 1lblkgc 1llgnac 1lpzuld
1lq9p9d 1lsghrb 1lwz3m3 1lzba3l 1m34qo2 1m9btei 1mcalnk 1mcgmz7 1mdckbu 1megrko 1mgtean
1ml6uqb 1moognt 1mpj809 1mr6d84 1mwplal 1mzha6y 1n00dzf 1n0gxt0 1n2wwgk 1n5mf37 1n5oq42
1n62z0r 1n83la0 1na5tu0 1nbwg61 1nc0mfc 1ncs44z 1nd8mvr 1ndjkr4 1nel628 1nf23k 1nio5hl
1nm1lus 1nnavw3 1nocomm 1nqziuu 1nrbgho 1nu8lxh 1ny9kjm 1nyb1f7 1o75s1q 1o8e8mj 1oas5ya
1oe48ov 1ofdp71 1oohz23 1oopjo0 1osndqa 1oz8kbp 1ozzzvv 1p0aimu 1p2bgl8 1p4dkfm 1pcc8jr
1pcy7dr 1pet0ni 1pfyqej 1pkkoo8 1pmjlav 1pqd9ac 1ptz77t 1pz4jdb 1q647yy 1qcmdc7 1qfb1lv
1qhll4h 1qihlzx 1qjnm2d 1qlta7l 1r45htl 1r47923 1r72mll 1rbn14o 1rcd7kc 1rhn1k0 1rkqhl4
1rkueoh 1rnhjwe 1rpdxqd 1rq6rz3 1rtljaf 1rweqzd 1rwjo1c 1rzovb3 1s0x7dm 1s20wui 1s3pznq
1s6zjov 1sbgjke 1sdambz 1sde3yl 1sfmvqn 1shmljv 1shq3d1 1skluwj 1sl1t5s 1sqberg 1swidui
1sxf4cr 1syw99t 1t8y0y9 1tb67ak 1tbmvvp 1tf4w69 1tfjtby 1tj7mqf 1tkf3el 1tkmjxe 1tkqrm0
1tm15pu 1tn2p5h 1tolfpg 1ts3tja 1tuhzvd 1twgnh9 1tzs0e2 1u1qwzm 1u3tzu8 1u3vqe1 1u7ckvt
1u91r1 1u9n3bi 1uag2t2 1uap5oo 1uauokc 1uazgnh 1ubk3h9 1umi209 1uq6mnd 1uu1iob 1uvyvmz
1uzee8t 1v01ppg 1v2dcc3 1vaj1rd 1vaw6bt 1ve1178 1vr9bv8 1vsx52n 1vymipn 1w2u8cw 1w59aly
1w59zp3 1w6vgz3 1w974i5 1wastav 1wix3l0 1wjwwss 1wst6e9 1wsxh44 1wtk8n 1wvuckt 1wy1boy
1x096x6 1x1e3ex 1x7s6uu 1xdpk1g 1xhrn01 1xhv2k0 1xj6sw 1xl4vdb 1xq50m 1xqutli 1xry1im
1xt0ddc 1xukb8j 1xulm4b 1xyb0io 1y38nba 1y4imwn 1y5498j 1y8ff9t 1yajgzu 1yds33i 1yjkb8z
1yocyo5 1ypmcn3 1ys95pc 1ysn902 1yt8y4y 1yvhpbz 1yx0u3h 1yyljaf 29r9ju 2iy8k6 2jnpxz 2msqy1
2nej3u 2sl0bd 2tmyp6 2wu6di 2z3vb5 2z5ov6 31kc10 348ud1 3cn3bo 3hphjx 3o3hl1 3pivtv 3u8dgu
3wctyp 3xxldz 3yuwgv 432qhu 48b5sp 48eku7 4chpmb 4djha9 4f7h43 4hchj3 4menri 4swkdb 4wta7z
4x0wwi 54drux 54x7kd 58odex 5ar84k 5dxky0 5f0tfh 5gj2qp 5k73tm 5kr1t7 5s0dmj 5vc4cu 5z8azl
6342l6 63wtgu 65pls6 670017 6cr7wj 6evknu 6fxzbs 6svf06 6ung0u 6w9tei 6wpsgn 6yyr54 6ztang
79dezg 79o9xl 7b24o4 7bxj0r 7kjvs3 7v42cn 7x00pv 8383du 88xt9e 8befno 8i0wwh 8oad83 8r4y90
8ssmb5 8umg3v 8ynjuj 8z4in8 91d394 980sc1 9ezudx 9f2ig5 9h3cp6 9ipktj 9qa6nk 9r4pvi 9sj8g9
9uwe2n 9v8x0h 9zp3rq 9zy2k4 a2hlx4 a3q55p a5hn47 a84spi abcmfi ac0zqx aeipvo afoncm agrxrp
ahw7os ajycsi akcimd al6zn7 am14vt amvc9i aouzkx aq1hgq aus7th avd9qw avg2o3 avmjzk ay2qz1
b1lvly b4k8qi b9men3 bcsswx bh2m4 bhimpr bia9it bj7pr2 bn90f3 bnmacd br1eej bzgwmk bzn80c
bzq5e c11dyn c1cw9v c1qpfx c1uyi0 c3z5vi c6s53 c9uerc ce228q cgu52s chux3b clxm6s cmmsp2
co4wns coizle cp2jto cq7s13 csk204 ctzvs2 cu4emx cwrm0b cy1qwv d4b294 d4htr4 da8zvy ddv52g
df1yl6 djcgkk dkxpzw dymaup dz51vf e4hi7k e4qfdw e5xxkg eb6cnv ee5a26 ee5l7z egk747 ei4fdn
eifizr emk2g7 enzzc2 esi318 evnw83 exqx8q ey1l0y f0p6c4 f7dick f7ucpr fcaxhu fcda7h fd7v9c
ffyx4m flt0n3 fojfkv fzp0ym g0vb7r g228b7 g4atl3 g4e7bn gd4nqt gd6z4k gnpni5 grto0 gtd0yv
gv1vga gw24mk gwv5fo h0jdmw h0mm5u h161dy h2fiqw h714nz hc233v hkr2o6 hmjz2n hojiw0 hsgwoj
htps2q hv4o1k hyu6kc i1nau3 i3j0zj i74k06 i88ll6 i8nhet ibf41c ick8tb ihvjod ikf74f ilgb8t
inolno ip0fem iv2rgx ix9xy izw5rn jftcga jkn4f5 jsx7v3 jtec02 jtqvb3 jxcci1 jxv1zn jzron2
k0nvmb k7shiy k8qujp kja29y klssfv knb6cp kp7tqv krhuij ksk38j ksqj79 kvxfcr kx1589 kx95b7
kxw8sr kyvny4 l0uu3n l72rym l8st3k l96ttz ld2omv ldrylg lfz4q8 lhzisf ljuca7 ljuy46 ll8f8x
lt3mu5 lw24au m3yacf mex9at mfxo04 mh108n mid0i9 mk5hjg mqjazc mtp427 mu5esv mw7sbl myolsa
n17ax1 n1hf1c n1vhxb n3o3h nbhh77 nbz0lw ncgljn nhxpfc nib6pk njnz3q nlejdw nmu46c np3r8h
npqq8i nw2xfl o0xjql o5727r o7xdbi o8201b o8fmc2 o92lbh oaoha7 occ4ux odblih ofy9d0 og00p2
ojag0 op14jh ot5mqz otapgy otlkcg ou6d6a ov10c5 p5xg2m p6p81j p93dfk pbii1e pe99pj pfcg39
pg9olh poygis pp0jcc pur2yb pzvel3 q1960 q4ruy0 q882wo qaaee qd47e3 qf6euy qhbdmg qnmbn4
qoizbi qp8wyd qq7gpt qr2vbx qrltpn qxd5hw qxr56a qybto1 r0rpmc r2prvk r3ujzk r6hr9y rdyxax
re859s rejnz rh4x93 rhrai4 ropzhs s3s6kg s3se4a sarbbt sign6i su3x1h svevaf svnh0b sx81g9
sy5nfm syqwg2 szisi4 t37nvn t3t0no t8h51s t8n7qk tac2b7 tax0a1 tcheeb tduxwk te6xy7 thq02b
thw1i1 tji5qx tycf27 tzcmbv ugefjx uqiwge uqwmvy urc5p1 uts89q vba4xb vbh6by vf9o59 vgdh9j
vgl3x7 vlpfr3 vsi156 w3izvs w8yc94 wb65ok wcmopg whdr7k whv593 wizfn5 wjft0l wmd2x9 wvh48g
wxod9r wyex8o x08q2t x2efnz x30q2y x5anig xb6wv0 xdzq0y xeemy4 xg2s2w xgowc7 xn1m98 xnzj9u
xrz870 xspshs xtwj5w xuk0bp xuoyto xxis8c xz9f24 y0h7h0 y1r051 y3camk y4uxqj y6ow2a y7hvlb
yduxac yeppvo ykfb9q ym7taj yn3vrk yq32r5 yrjqi6 ysq9sx yvcy8h yxlqrn z2b6ta z7cxh4 zb1a25
zdirgw zeuguu zhmci7 ziezqn zihxw3 zj19yy zoe7v9 ztspnc
`;

const FNV_OFFSET = 0x811c9dc5;
const FNV_PRIME = 0x01000193;

const standard = new Set(FINGERPRINTS.trim().split(/\s+/));

function fingerprint(text: string): string {
  const letters = text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  let hash = FNV_OFFSET;
  for (let index = 0; index < letters.length; index += 1) {
    hash = Math.imul(hash ^ letters.charCodeAt(index), FNV_PRIME);
  }
  return (hash >>> 0).toString(36);
}

export const isCrisStandardText = (text: string) => standard.has(fingerprint(text));
