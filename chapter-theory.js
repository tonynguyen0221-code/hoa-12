/* === HÓA HỌC 12 STUDIO — LÝ THUYẾT CƠ BẢN 8 CHƯƠNG HÓA 12 (CT GDPT 2018) (v2.330) === */
(function () {
  'use strict';

  const CHAPTER_THEORY_DATA = {
    'Chương 1: Ester – Lipid': {
      num: 1,
      short: 'Ester – Lipid',
      badge: 'Hữu cơ 12',
      accent: 'amber',
      summary: 'Cấu tạo – danh pháp ester, phản ứng xà phòng hóa, chất béo (triglyceride), xà phòng và chất giặt rửa.',
      lessons: [
        {
          id: 'c1-ester',
          title: '1. Ester',
          blocks: [
            {
              heading: 'Khái niệm, CTPT & Danh pháp',
              items: [
                'Thay nhóm <b>–OH</b> ở nhóm carboxyl của carboxylic acid bằng nhóm <b>–OR\'</b> thu được ester: <b>R–COO–R\'</b> (R là H hoặc gốc hydrocarbon; R\' là gốc hydrocarbon).',
                '<b>Ester no, đơn chức, mạch hở</b>: C<sub>n</sub>H<sub>2n</sub>O<sub>2</sub> (n ≥ 2). Số đồng phân cấu tạo nhanh: n=2 (1), n=3 (2), n=4 (4), n=5 (9).',
                '<b>Danh pháp</b>: Tên gốc R\' + tên gốc acid RCOO<sup>−</sup> (đổi <i>-ic → -ate</i>). Ví dụ: HCOOCH<sub>3</sub> (<i>methyl formate</i>), CH<sub>3</sub>COOC<sub>2</sub>H<sub>5</sub> (<i>ethyl acetate</i>), CH<sub>2</sub>=CHCOOCH<sub>3</sub> (<i>methyl acrylate</i>), CH<sub>3</sub>COOCH=CH<sub>2</sub> (<i>vinyl acetate</i>), CH<sub>3</sub>COOC<sub>6</sub>H<sub>5</sub> (<i>phenyl acetate</i>).'
              ]
            },
            {
              heading: 'Tính chất vật lí & Tính chất hóa học',
              items: [
                '<b>Vật lí</b>: Không tạo liên kết hydrogen giữa các phân tử → nhiệt độ sôi <b>thấp hơn hẳn</b> acid và alcohol cùng M (t°<sub>s</sub>: acid &gt; alcohol &gt; ester). Ít tan trong nước, nhẹ hơn nước, có mùi thơm đặc trưng (<i>isoamyl acetate</i>: mùi chuối chín; <i>benzyl acetate</i>: mùi hoa nhài; <i>ethyl butyrate</i>: mùi dứa).',
                '<b>Thủy phân trong môi trường acid (H<sup>+</sup>, t°)</b>: Phản ứng <b>thuận nghịch</b>:<br>RCOOR\' + H<sub>2</sub>O ⇌ RCOOH + R\'OH',
                '<b>Thủy phân trong môi trường kiềm (Xà phòng hóa, NaOH/KOH, t°)</b>: Phản ứng <b>một chiều</b>:<br>RCOOR\' + NaOH → RCOONa + R\'OH',
                '<b>Điều chế (Phản ứng ester hóa)</b>: RCOOH + R\'OH ⇌ RCOOR\' + H<sub>2</sub>O (xúc tác H<sub>2</sub>SO<sub>4</sub> đặc, t°). H<sub>2</sub>SO<sub>4</sub> đặc vừa xúc tác vừa hút nước để chuyển dịch cân bằng theo chiều thuận.'
              ]
            }
          ]
        },
        {
          id: 'c1-lipid',
          title: '2. Lipid & Chất béo',
          blocks: [
            {
              heading: 'Cấu tạo & Các acid béo trọng tâm',
              items: [
                '<b>Chất béo (Triglyceride)</b> là triester của <b>glycerol</b> C<sub>3</sub>H<sub>5</sub>(OH)<sub>3</sub> với các <b>acid béo</b> (acid đơn chức, mạch C dài không phân nhánh, số C chẵn từ 12–24). Công thức chung: (RCOO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub>.',
                '<b>4 gốc acid béo bắt buộc thuộc</b>:<br>• <b>Palmitic</b> (no): C<sub>15</sub>H<sub>31</sub>COOH → <b>Tripalmitin</b> (C<sub>15</sub>H<sub>31</sub>COO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub> (M = 806)<br>• <b>Stearic</b> (no): C<sub>17</sub>H<sub>35</sub>COOH → <b>Tristearin</b> (C<sub>17</sub>H<sub>35</sub>COO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub> (M = 890)<br>• <b>Oleic</b> (1 nối đôi C=C, <i>cis</i>): C<sub>17</sub>H<sub>33</sub>COOH → <b>Triolein</b> (C<sub>17</sub>H<sub>33</sub>COO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub> (M = 884)<br>• <b>Linoleic</b> (2 nối đôi C=C, <i>cis</i>): C<sub>17</sub>H<sub>31</sub>COOH → <b>Trilinolein</b> (C<sub>17</sub>H<sub>31</sub>COO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub> (M = 878)',
                '<b>Acid béo omega-3, omega-6</b>: Vị trí liên kết đôi C=C đầu tiên tính từ đầu nhóm –CH<sub>3</sub> (đầu ω). Linoleic là omega-6; α-linolenic (C<sub>17</sub>H<sub>29</sub>COOH, 3 C=C), EPA, DHA là omega-3.'
              ]
            },
            {
              heading: 'Tính chất vật lí & Hóa học',
              items: [
                'Chất béo chứa nhiều gốc acid béo <b>no</b> (mỡ động vật) ở thể <b>rắn</b>; chứa nhiều gốc <b>không no</b> (dầu thực vật) ở thể <b>lỏng</b>. Không tan trong nước, nhẹ hơn nước.',
                '<b>Xà phòng hóa</b>: (RCOO)<sub>3</sub>C<sub>3</sub>H<sub>5</sub> + 3NaOH → 3RCOONa + C<sub>3</sub>H<sub>5</sub>(OH)<sub>3</sub>.',
                '<b>Hydrogen hóa</b> (Ni, t°, p): Chuyển chất béo lỏng (không no) thành chất béo rắn (no, làm bơ thực vật / margarine): Triolein + 3H<sub>2</sub> → Tristearin.',
                '<b>Oxi hóa bởi O<sub>2</sub> không khí</b>: Liên kết C=C trong chất béo không no bị oxi hóa chậm tạo các hợp chất có mùi khó chịu (hiện tượng dầu mỡ bị <b>ôi thiu</b>).'
              ]
            }
          ]
        },
        {
          id: 'c1-xaphong',
          title: '3. Xà phòng & Chất giặt rửa',
          blocks: [
            {
              heading: 'Cấu tạo & Cơ chế giặt rửa',
              items: [
                '<b>Xà phòng</b>: Muối sodium hoặc potassium của acid béo (RCOONa, RCOOK). Điều chế bằng phản ứng xà phòng hóa chất béo hoặc trung hòa acid béo.',
                '<b>Chất giặt rửa tổng hợp</b>: Không phải muối của acid béo, thường là muối sodium của alkylsulfate (R–OSO<sub>3</sub>Na) hoặc alkylbenzenesulfonate (R–C<sub>6</sub>H<sub>4</sub>–SO<sub>3</sub>Na).',
                '<b>Cấu tạo lưỡng cực</b>: Gồm <b>đầu ưa nước</b> (nhóm –COO<sup>−</sup>, –SO<sub>3</sub><sup>−</sup>) và <b>đuôi kị nước</b> (gốc hydrocarbon mạch dài). Đuôi kị nước bám vào vết dầu mỡ, đầu ưa nước hướng ra nước kéo vết bẩn tách khỏi bề mặt vải.',
                '<b>Ưu/nhược điểm</b>: Xà phòng <b>dễ phân hủy sinh học</b> nhưng <b>mất tác dụng trong nước cứng</b> (tạo kết tủa (RCOO)<sub>2</sub>Ca, (RCOO)<sub>2</sub>Mg). Chất giặt rửa tổng hợp <b>dùng được với nước cứng</b> nhưng gốc hydrocarbon phân nhánh <b>khó phân hủy sinh học</b>.'
              ]
            }
          ]
        },
        {
          id: 'c1-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Bẫy lý thuyết cực hay gặp',
              items: [
                '⚠️ <b>Ester của phenol</b> (RCOOC<sub>6</sub>H<sub>4</sub>R\'): Tác dụng với NaOH theo tỉ lệ <b>1 : 2</b> tạo <b>2 muối + 1 H<sub>2</sub>O</b> (không tạo alcohol).',
                '⚠️ <b>Ester của alcohol không bền</b>: RCOOCH=CH–R\' + NaOH → muối + <b>aldehyde</b>; RCOOC(R")=CH<sub>2</sub> + NaOH → muối + <b>ketone</b>.',
                '⚠️ <b>Ester của formic acid</b> (HCOOR\'): Có nhóm –CHO ẩn → tham gia <b>phản ứng tráng bạc</b> (thuốc thử Tollens) và làm mất màu nước Br<sub>2</sub>.',
                '⚠️ Đốt cháy ester <b>no, đơn chức, mạch hở</b> luôn có <b>n<sub>CO2</sub> = n<sub>H2O</sub></b>. Thủy phân chất béo luôn có <b>n<sub>NaOH</sub> = 3n<sub>glycerol</sub></b>.'
              ]
            }
          ]
        }
      ]
    },

    'Chương 2: Carbohydrate': {
      num: 2,
      short: 'Carbohydrate',
      badge: 'Hữu cơ 12',
      accent: 'emerald',
      summary: 'Monosaccharide (glucose, fructose), disaccharide (saccharose, maltose), polysaccharide (tinh bột, cellulose).',
      lessons: [
        {
          id: 'c2-mono',
          title: '1. Glucose & Fructose',
          blocks: [
            {
              heading: 'Cấu tạo & Tính chất vật lí',
              items: [
                'Đều có CTPT <b>C<sub>6</sub>H<sub>12</sub>O<sub>6</sub></b> (M = 180), là đồng phân của nhau. Chất rắn kết tinh, không màu, vị ngọt (fructose ngọt hơn glucose và mật ong chứa nhiều fructose), dễ tan trong nước.',
                '<b>Glucose</b>: Dạng mạch hở là <i>polyhydroxy aldehyde</i> CH<sub>2</sub>OH–(CHOH)<sub>4</sub>–CHO; trong dung dịch tồn tại chủ yếu ở dạng <b>mạch vòng 6 cạnh</b> (α-glucose và β-glucose) có nhóm <b>–OH hemiacetal</b> ở C<sub>1</sub>.',
                '<b>Fructose</b>: Dạng mạch hở là <i>polyhydroxy ketone</i> CH<sub>2</sub>OH–(CHOH)<sub>3</sub>–CO–CH<sub>2</sub>OH; trong dung dịch tồn tại chủ yếu ở dạng <b>mạch vòng 5 cạnh hoặc 6 cạnh</b> có nhóm –OH hemiketal.'
              ]
            },
            {
              heading: 'Tính chất hóa học cốt lõi',
              items: [
                '<b>Tính chất polyalcohol (nhiều nhóm –OH kề nhau)</b>: Cả 2 đều hòa tan <b>Cu(OH)<sub>2</sub></b> ở nhiệt độ thường tạo dung dịch màu <b>xanh lam</b>.',
                '<b>Tính chất nhóm –CHO (phản ứng với thuốc thử Tollens & Cu(OH)<sub>2</sub>/OH<sup>−</sup>, t°)</b>: Cả glucose và fructose (do fructose chuyển hóa thành glucose trong môi trường kiềm) đều cho <b>kết tủa Ag</b> (tỉ lệ 1 : 2) và <b>kết tủa đỏ gạch Cu<sub>2</sub>O</b>.',
                '<b>Phân biệt Glucose và Fructose</b>: Dùng <b>nước bromine (Br<sub>2</sub>)</b>! Chỉ <b>glucose làm mất màu nước Br<sub>2</sub></b> (tạo gluconic acid C<sub>5</sub>H<sub>11</sub>O<sub>5</sub>COOH); <b>fructose không làm mất màu nước Br<sub>2</sub></b>.',
                '<b>Phản ứng nhóm –OH hemiacetal của glucose</b>: Tác dụng với CH<sub>3</sub>OH/HCl khan tạo methyl α/β-glucoside.',
                '<b>Lên men rượu</b>: C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> → 2C<sub>2</sub>H<sub>5</sub>OH + 2CO<sub>2</sub> (enzyme). Lên men lactic: C<sub>6</sub>H<sub>12</sub>O<sub>6</sub> → 2CH<sub>3</sub>CH(OH)COOH.'
              ]
            }
          ]
        },
        {
          id: 'c2-di',
          title: '2. Saccharose & Maltose',
          blocks: [
            {
              heading: 'Cấu tạo & Tính chất',
              items: [
                'Đều có CTPT <b>C<sub>12</sub>H<sub>22</sub>O<sub>11</sub></b> (M = 342), là disaccharide, chất rắn kết tinh, vị ngọt, dễ tan trong nước.',
                '<b>Saccharose</b>: Tạo từ 1 gốc <b>α-glucose</b> và 1 gốc <b>β-fructose</b> qua liên kết <b>α-1,2-glycoside</b> → <b>không còn nhóm –OH hemiacetal</b> → không mở vòng → <b>không tráng bạc, không làm mất màu Br<sub>2</sub></b>.',
                '<b>Maltose</b>: Tạo từ 2 gốc <b>α-glucose</b> qua liên kết <b>α-1,4-glycoside</b> → <b>còn 1 nhóm –OH hemiacetal</b> → mở vòng được → <b>có tráng bạc, làm mất màu nước Br<sub>2</sub></b>.',
                '<b>Phản ứng chung</b>: Đều hòa tan <b>Cu(OH)<sub>2</sub></b> ở t° thường tạo dung dịch xanh lam; đều <b>thủy phân trong môi trường acid</b> (không thủy phân trong kiềm):<br>• Saccharose + H<sub>2</sub>O → 1 Glucose + 1 Fructose<br>• Maltose + H<sub>2</sub>O → 2 Glucose'
              ]
            }
          ]
        },
        {
          id: 'c2-poly',
          title: '3. Tinh bột & Cellulose',
          blocks: [
            {
              heading: 'Cấu tạo & Phản ứng đặc trưng',
              items: [
                'Đều có công thức <b>(C<sub>6</sub>H<sub>10</sub>O<sub>5</sub>)<sub>n</sub></b> (M mắt xích = 162), nhưng <b>không phải đồng phân</b> của nhau vì hệ số n khác nhau.',
                '<b>Tinh bột</b>: Gồm các gốc <b>α-glucose</b>. Chia 2 loại: <b>Amylose</b> (mạch không phân nhánh, xoắn lò xo, liên kết α-1,4-glycoside) và <b>Amylopectin</b> (mạch phân nhánh, liên kết α-1,4 và α-1,6-glycoside, chiếm ~70–80%). Không tan trong nước lạnh, tạo hồ tinh bột trong nước nóng; tác dụng với <b>I<sub>2</sub> tạo màu xanh tím</b>.',
                '<b>Cellulose</b>: Gồm các gốc <b>β-glucose</b> nối bằng liên kết <b>β-1,4-glycoside</b>, mạch thẳng không phân nhánh. Mỗi mắt xích có <b>3 nhóm –OH tự do</b>: [C<sub>6</sub>H<sub>7</sub>O<sub>2</sub>(OH)<sub>3</sub>]<sub>n</sub>.',
                '<b>Phản ứng riêng của Cellulose</b>:<br>• Tan trong <b>nước Schweizer</b> [Cu(NH<sub>3</sub>)<sub>4</sub>](OH)<sub>2</sub>.<br>• Tác dụng với <b>HNO<sub>3</sub> đặc / H<sub>2</sub>SO<sub>4</sub> đặc, t°</b> tạo <b>cellulose trinitrate</b> [C<sub>6</sub>H<sub>7</sub>O<sub>2</sub>(ONO<sub>2</sub>)<sub>3</sub>]<sub>n</sub> (thuốc súng không khói, M mắt xích = 297).',
                '<b>Thủy phân hoàn toàn</b> (H<sup>+</sup>, t° hoặc enzyme): Cả tinh bột và cellulose đều tạo <b>glucose</b>.'
              ]
            }
          ]
        },
        {
          id: 'c2-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Tổng hợp nhanh tránh mất điểm oan',
              items: [
                '⚠️ <b>Thủy phân</b>: Chỉ disaccharide & polysaccharide bị thủy phân (trong acid hoặc enzyme — <b>KHÔNG</b> thủy phân trong môi trường kiềm). Glucose & fructose <b>không bị thủy phân</b>.',
                '⚠️ <b>Tráng bạc (Tollens)</b>: Glucose, Fructose, Maltose (<b>Saccharose, Tinh bột, Cellulose KHÔNG</b>).',
                '⚠️ <b>Hòa tan Cu(OH)<sub>2</sub> ở t° thường</b>: Glucose, Fructose, Saccharose, Maltose (Tinh bột, Cellulose KHÔNG).',
                '⚠️ <b>Độ ngọt tăng dần</b>: Maltose &lt; Glucose &lt; Saccharose &lt; Fructose.'
              ]
            }
          ]
        }
      ]
    },

    'Chương 3: Hợp chất chứa nitrogen': {
      num: 3,
      short: 'Hợp chất chứa N',
      badge: 'Hữu cơ 12',
      accent: 'indigo',
      summary: 'Amine (bậc, tính base, aniline), amino acid (lưỡng tính, điện di), peptide (phản ứng biuret), protein và enzyme.',
      lessons: [
        {
          id: 'c3-amine',
          title: '1. Amine',
          blocks: [
            {
              heading: 'Phân loại, Bậc amine & Vật lí',
              items: [
                'Thay H trong NH<sub>3</sub> bằng gốc hydrocarbon → amine. <b>Bậc amine = số gốc hydrocarbon gắn trực tiếp vào N</b> (bậc I: RNH<sub>2</sub>; bậc II: R–NH–R\'; bậc III: R–N(R\')R").',
                '<b>Amine no, đơn chức, mạch hở</b>: C<sub>n</sub>H<sub>2n+3</sub>N (n ≥ 1). Đồng phân: C<sub>2</sub>H<sub>7</sub>N (2), C<sub>3</sub>H<sub>9</sub>N (4), C<sub>4</sub>H<sub>11</sub>N (8).',
                '<b>Trạng thái</b>: CH<sub>3</sub>NH<sub>2</sub>, C<sub>2</sub>H<sub>5</sub>NH<sub>2</sub>, (CH<sub>3</sub>)<sub>2</sub>NH, (CH<sub>3</sub>)<sub>3</sub>N là <b>chất khí</b> ở điều kiện thường, mùi khai khó chịu, tan rất tốt trong nước. <b>Aniline</b> (C<sub>6</sub>H<sub>5</sub>NH<sub>2</sub>) là chất lỏng, ít tan trong nước, rất độc, dễ bị oxi hóa hóa nâu ngoài không khí.'
              ]
            },
            {
              heading: 'Tính chất hóa học đặc trưng',
              items: [
                '<b>Tính base</b>: Các alkylamine (mạch hở) làm <b>quỳ tím hóa xanh</b>, phenolphthalein hóa hồng. <b>Aniline tính base rất yếu → KHÔNG làm đổi màu quỳ tím</b>.',
                '<b>So sánh lực base</b>: Amine thơm (C<sub>6</sub>H<sub>5</sub>NH<sub>2</sub>) &lt; NH<sub>3</sub> &lt; Amine no mạch hở (CH<sub>3</sub>NH<sub>2</sub> &lt; C<sub>2</sub>H<sub>5</sub>NH<sub>2</sub> &lt; (CH<sub>3</sub>)<sub>2</sub>NH).',
                '<b>Tác dụng với acid (HCl)</b>: RNH<sub>2</sub> + HCl → RNH<sub>3</sub>Cl (muối tan tốt trong nước).',
                '<b>Tác dụng với HNO<sub>2</sub></b>: Alkylamine bậc I + HNO<sub>2</sub> → alcohol + <b>N<sub>2</sub>↑</b> + H<sub>2</sub>O; Aniline + HNO<sub>2</sub> + HCl (0–5°C) → <b>muối diazonium</b> [C<sub>6</sub>H<sub>5</sub>N<sub>2</sub>]<sup>+</sup>Cl<sup>−</sup>.',
                '<b>Phản ứng ở nhân thơm của Aniline</b>: C<sub>6</sub>H<sub>5</sub>NH<sub>2</sub> + 3Br<sub>2</sub> → <b>2,4,6-tribromoaniline ↓ trắng</b> + 3HBr (dùng nhận biết aniline).',
                '<b>Tạo phức với Cu(OH)<sub>2</sub></b>: Methylamine/ethylamine hòa tan Cu(OH)<sub>2</sub> tạo dung dịch phức màu <b>xanh lam</b>.'
              ]
            }
          ]
        },
        {
          id: 'c3-aa',
          title: '2. Amino acid',
          blocks: [
            {
              heading: '5 α-amino acid phải thuộc nằm lòng',
              items: [
                '<b>Glycine (Gly)</b>: H<sub>2</sub>N–CH<sub>2</sub>–COOH (M = 75, trung tính, quỳ không đổi màu).',
                '<b>Alanine (Ala)</b>: CH<sub>3</sub>–CH(NH<sub>2</sub>)–COOH (M = 89, trung tính).',
                '<b>Valine (Val)</b>: (CH<sub>3</sub>)<sub>2</sub>CH–CH(NH<sub>2</sub>)–COOH (M = 117, trung tính).',
                '<b>Lysine (Lys)</b>: H<sub>2</sub>N–[CH<sub>2</sub>]<sub>4</sub>–CH(NH<sub>2</sub>)–COOH (M = 146, 2 nhóm –NH<sub>2</sub> & 1 –COOH → <b>làm quỳ hóa xanh</b>).',
                '<b>Glutamic acid (Glu)</b>: HOOC–[CH<sub>2</sub>]<sub>2</sub>–CH(NH<sub>2</sub>)–COOH (M = 147, 1 –NH<sub>2</sub> & 2 –COOH → <b>làm quỳ hóa đỏ</b>; muối monosodium glutamate là <b>bột ngọt/mì chính</b>).'
              ]
            },
            {
              heading: 'Tính chất hóa học & Tính điện di',
              items: [
                'Ở trạng thái rắn và dung dịch, amino acid tồn tại chủ yếu ở dạng <b>ion lưỡng cực</b> (H<sub>3</sub>N<sup>+</sup>–R–COO<sup>−</sup>) → chất rắn kết tinh, t°<sub>nc</sub> cao, dễ tan trong nước.',
                '<b>Tính lưỡng tính</b>: Tác dụng với cả acid mạnh (HCl) và base mạnh (NaOH).',
                '<b>Tính điện di</b>: Trong điện trường ở pH khác nhau:<br>• pH thấp (môi trường acid) → tồn tại dạng <b>cation</b> → di chuyển về <b>cực âm (cathode)</b>.<br>• pH cao (môi trường base) → tồn tại dạng <b>anion</b> → di chuyển về <b>cực dương (anode)</b>.<br>• Tại pH = pI (điểm đẳng điện) → hầu như <b>không di chuyển</b>.',
                '<b>Phản ứng ester hóa</b> nhóm –COOH và <b>phản ứng trùng ngưng</b> (ε-aminocaproic acid → tơ capron; ω-aminoenanthic acid → tơ enang).'
              ]
            }
          ]
        },
        {
          id: 'c3-pep',
          title: '3. Peptide, Protein & Enzyme',
          blocks: [
            {
              heading: 'Peptide & Phản ứng màu Biuret',
              items: [
                '<b>Peptide</b>: Tạo từ các đơn vị <b>α-amino acid</b> liên kết với nhau qua <b>liên kết peptide (–CO–NH–)</b>. Đầu trái còn –NH<sub>2</sub> (đầu N), đầu phải còn –COOH (đầu C).',
                'Peptide gồm <i>k</i> gốc α-amino acid có <b>(k − 1) liên kết peptide</b>.',
                '<b>Phản ứng màu Biuret</b>: Các peptide có từ <b>2 liên kết peptide trở lên (tripeptide trở lên)</b> và protein tác dụng với Cu(OH)<sub>2</sub> trong môi trường kiềm tạo phức chất màu <b>tím đặc trưng</b>. <b>Dipeptide KHÔNG có phản ứng màu biuret!</b>',
                '<b>Thủy phân</b> (H<sup>+</sup>, OH<sup>−</sup> hoặc enzyme): Peptide/Protein → các α-amino acid.'
              ]
            },
            {
              heading: 'Protein & Enzyme',
              items: [
                '<b>Protein hình sợi</b> (keratin ở tóc/móng, collagen, tơ tằm): <b>Không tan</b> trong nước. <b>Protein hình cầu</b> (albumin lòng trắng trứng, hemoglobin): <b>Tan</b> trong nước tạo dung dịch keo.',
                '<b>Sự đông tụ protein</b>: Xảy ra khi đun nóng, thêm acid, base hoặc muối của kim loại nặng (do cấu trúc không gian bị phá vỡ).',
                '<b>Phản ứng với HNO<sub>3</sub> đặc</b>: Protein (có gốc thơm) + HNO<sub>3</sub> đặc → <b>kết tủa màu vàng</b>.',
                '<b>Enzyme</b>: Phần lớn là protein, đóng vai trò <b>chất xúc tác sinh học</b> có <b>tính chọn lọc rất cao</b> và làm tăng tốc độ phản ứng sinh hóa cực lớn ở điều kiện nhiệt độ, pH êm dịu.'
              ]
            }
          ]
        },
        {
          id: 'c3-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Chốt nhanh các bẫy Chương 3',
              items: [
                '⚠️ <b>Đầu N và đầu C khác nhau</b>: Gly–Ala và Ala–Gly là <b>2 dipeptide đồng phân khác nhau</b>.',
                '⚠️ <b>Dipeptide</b> (vd: Gly–Ala) chỉ có 1 liên kết peptide → <b>KHÔNG</b> tạo màu tím với Cu(OH)<sub>2</sub>.',
                '⚠️ <b>Rửa ống nghiệm dính aniline</b>: Tráng bằng dung dịch <b>HCl</b> (tạo muối C<sub>6</sub>H<sub>5</sub>NH<sub>3</sub>Cl tan) rồi rửa sạch bằng nước.',
                '⚠️ <b>M peptide</b> = ΣM<sub>aa</sub> − 18 × (số gốc − 1).'
              ]
            }
          ]
        }
      ]
    },

    'Chương 4: Polymer': {
      num: 4,
      short: 'Polymer',
      badge: 'Hữu cơ 12',
      accent: 'purple',
      summary: 'Đại cương polymer (trùng hợp, trùng ngưng, mạch không gian), chất dẻo, composite, tơ, cao su và keo dán.',
      lessons: [
        {
          id: 'c4-dc',
          title: '1. Đại cương Polymer',
          blocks: [
            {
              heading: 'Cấu trúc mạch & Tính chất vật lí',
              items: [
                '<b>Mạch không phân nhánh</b>: PE, PP, PVC, PS, tinh bột (amylose), cellulose, tơ nylon-6,6...',
                '<b>Mạch phân nhánh</b>: <b>Amylopectin</b> (tinh bột), <b>glycogen</b>.',
                '<b>Mạch mạng không gian</b>: <b>Cao su lưu hóa</b>, <b>nhựa bakelite (PPF)</b> → không nóng chảy, không tan trong dung môi thông thường.',
                'Hầu hết polymer là chất rắn, không bay hơi, không có t°<sub>nc</sub> xác định. Phần lớn là <b>chất nhiệt dẻo</b> (tái chế được); nhựa bakelite là <b>chất nhiệt rắn</b>.'
              ]
            },
            {
              heading: 'Phản ứng điều chế & Biến đổi mạch',
              items: [
                '<b>Phản ứng trùng hợp</b>: Monomer phải có <b>liên kết bội (C=C)</b> hoặc <b>vòng kém bền</b> (vd: caprolactam → tơ capron). Không giải phóng phân tử nhỏ.',
                '<b>Phản ứng trùng ngưng</b>: Monomer phải có ít nhất <b>2 nhóm chức</b> có khả năng phản ứng tạo liên kết, đồng thời giải phóng phân tử nhỏ (thường là H<sub>2</sub>O). Ví dụ: nylon-6,6, nylon-6, tơ lapsan (PET), nhựa PPF.',
                '<b>Cắt mạch</b> (thủy phân tinh bột/cellulose/nylon-6,6, depolymer hóa PS); <b>Giữ nguyên mạch</b> (PVC + Cl<sub>2</sub>, PVAc + NaOH → PVA); <b>Tăng mạch</b> (lưu hóa cao su bằng S tạo cầu nối –S–S–).'
              ]
            }
          ]
        },
        {
          id: 'c4-vl',
          title: '2. Chất dẻo, Tơ, Cao su, Keo dán',
          blocks: [
            {
              heading: 'Chất dẻo & Vật liệu Composite',
              items: [
                '<b>PE</b> (polyethylene), <b>PP</b> (polypropylene), <b>PVC</b> (poly(vinyl chloride)), <b>PS</b> (polystyrene), <b>PMMA</b> (poly(methyl methacrylate) — <i>thủy tinh hữu cơ plexiglas</i>), <b>PPF</b> (nhựa phenol-formaldehyde).',
                '<b>Vật liệu composite</b>: Gồm <b>vật liệu nền</b> (polymer) + <b>vật liệu cốt</b> (sợi thủy tinh, sợi carbon, bột gỗ...) → nhẹ, bền cơ học, chịu nhiệt tốt hơn polymer đơn lẻ.'
              ]
            },
            {
              heading: 'Phân loại Tơ (rất hay thi!)',
              items: [
                '<b>Tơ thiên nhiên</b>: Bông, len, tơ tằm.',
                '<b>Tơ bán tổng hợp (nhân tạo)</b>: <b>Tơ visco</b>, <b>tơ cellulose acetate</b> (chế biến hóa học từ cellulose thiên nhiên).',
                '<b>Tơ tổng hợp</b>:<br>• <i>Tơ polyamide</i> (kém bền trong acid & kiềm do có nhóm –CO–NH–): <b>Nylon-6,6</b> (hexamethylenediamine + adipic acid), <b>Nylon-6 / Capron</b> (trùng hợp caprolactam hoặc trùng ngưng ε-aminocaproic acid).<br>• <i>Tơ polyester</i>: <b>Tơ lapsan (PET)</b>.<br>• <i>Tơ vinylic</i>: <b>Tơ nitron / olon</b> (trùng hợp acrylonitrile CH<sub>2</sub>=CH–CN, giữ nhiệt tốt dùng dệt áo ấm).'
              ]
            },
            {
              heading: 'Cao su & Keo dán',
              items: [
                '<b>Cao su thiên nhiên</b>: Polymer của <b>isoprene</b> (cấu hình <i>cis</i>-polyisoprene). Lưu hóa với S (~1–3%) tạo cầu nối disulfide giúp đàn hồi, chịu nhiệt, bền cơ học hơn.',
                '<b>Cao su tổng hợp</b>: <b>Cao su buna</b> (trùng hợp buta-1,3-diene), <b>buna-S</b> (đồng trùng hợp buta-1,3-diene + styrene), <b>buna-N</b> (buta-1,3-diene + acrylonitrile, chịu dầu tốt), <b>cao su isoprene</b>, <b>cao su chloroprene</b>.',
                '<b>Keo dán</b>: Nhựa vá săm (cao su tan trong dung môi hữu cơ), <b>keo dán epoxy</b> (2 thành phần: nhựa epoxy + chất đóng rắn amine), <b>keo poly(urea-formaldehyde)</b>.'
              ]
            }
          ]
        },
        {
          id: 'c4-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Bẫy hay sai nhất ở Chương 4',
              items: [
                '⚠️ <b>Cao su buna-S</b>: Chữ <b>S là Styrene</b>, KHÔNG phải nguyên tố lưu huỳnh (Sulfur)!',
                '⚠️ <b>Tơ tằm, len, tơ nylon-6,6, tơ capron</b> đều có liên kết –CO–NH– → <b>kém bền trong cả môi trường acid và kiềm</b> (không giặt bằng xà phòng có độ kiềm cao).',
                '⚠️ <b>Tơ visco và tơ cellulose acetate</b> là <b>tơ bán tổng hợp</b> (KHÔNG phải tơ tổng hợp, cũng KHÔNG phải tơ thiên nhiên).',
                '⚠️ <b>Tơ nitron (olon)</b> điều chế bằng <b>trùng hợp</b> (không phải trùng ngưng) dù là tơ tổng hợp; <b>tơ capron</b> có thể điều chế bằng cả trùng hợp (caprolactam) lẫn trùng ngưng.'
              ]
            }
          ]
        }
      ]
    },

    'Chương 5: Pin điện và điện phân': {
      num: 5,
      short: 'Pin điện & Điện phân',
      badge: 'Vô cơ 12',
      accent: 'blue',
      summary: 'Cặp oxi hóa – khử, thế điện cực chuẩn E°, quy tắc alpha, pin Galvani, và điện phân nóng chảy / dung dịch.',
      lessons: [
        {
          id: 'c5-the',
          title: '1. Thế điện cực chuẩn & Dãy điện hóa',
          blocks: [
            {
              heading: 'Cặp oxi hóa – khử & Ý nghĩa giá trị E°',
              items: [
                'Cặp oxi hóa – khử viết dạng <b>M<sup>n+</sup>/M</b> (dạng oxi hóa trước, dạng khử sau).',
                '<b>Quy ước</b>: Thế điện cực chuẩn của điện cực hydrogen chuẩn <b>E°<sub>2H+/H2</sub> = 0,00 V</b> (ở 25°C, nồng độ 1 M, áp suất khí 1 bar).',
                '<b>Ý nghĩa E°</b>: Giá trị <b>E° càng nhỏ</b> → tính <b>khử của M càng mạnh</b>, tính oxi hóa của M<sup>n+</sup> càng yếu. Giá trị <b>E° càng lớn</b> → tính <b>oxi hóa của M<sup>n+</sup> càng mạnh</b>, tính khử của M càng yếu.',
                '<b>Quy tắc Alpha (α)</b>: Phản ứng tự xảy ra theo chiều <b>chất oxi hóa mạnh hơn + chất khử mạnh hơn → chất khử yếu hơn + chất oxi hóa yếu hơn</b> (cặp có E° lớn nhận e, cặp có E° nhỏ nhường e).',
                '<b>Cặp đặc biệt cần nhớ</b>: E°<sub>Cu2+/Cu</sub> = +0,34 V &lt; E°<sub>Fe3+/Fe2+</sub> = +0,77 V &lt; E°<sub>Ag+/Ag</sub> = +0,80 V → Cu khử được Fe<sup>3+</sup> về Fe<sup>2+</sup>; Fe<sup>2+</sup> khử được Ag<sup>+</sup> tạo Ag↓.'
              ]
            }
          ]
        },
        {
          id: 'c5-pin',
          title: '2. Pin điện hóa (Pin Galvani)',
          blocks: [
            {
              heading: 'Cấu tạo & Nguyên tắc hoạt động',
              items: [
                'Gồm 2 điện cực nhúng vào 2 dung dịch chất điện li nối với nhau qua <b>cầu muối</b> (thường chứa KCl hoặc KNO<sub>3</sub> bão hòa để <b>trung hòa điện tích</b> hai dung dịch và khép kín mạch).',
                '<b>Cực âm (Anode)</b>: Cặp có <b>E° nhỏ hơn</b> → xảy ra quá trình <b>oxi hóa</b> (M → M<sup>n+</sup> + ne, thanh kim loại bị ăn mòn/giảm khối lượng).',
                '<b>Cực dương (Cathode)</b>: Cặp có <b>E° lớn hơn</b> → xảy ra quá trình <b>khử</b> (X<sup>m+</sup> + me → X, kim loại bám vào làm tăng khối lượng điện cực).',
                '<b>Chiều dòng electron</b>: Đi ở mạch ngoài từ <b>Anode (−) → Cathode (+)</b> (ngược chiều dòng điện quy ước).',
                '<b>Sức điện động chuẩn của pin</b>:<br><b>E°<sub>pin</sub> = E°<sub>cathode (+)</sub> − E°<sub>anode (−)</sub> &gt; 0</b>'
              ]
            }
          ]
        },
        {
          id: 'c5-dp',
          title: '3. Điện phân',
          blocks: [
            {
              heading: 'Quy tắc điện cực (CẨN THẬN NGƯỢC DẤU PIN!)',
              items: [
                'Trong bình điện phân: <b>Cathode là cực ÂM (−)</b> (xảy ra sự <b>khử</b> cation/H<sub>2</sub>O); <b>Anode là cực DƯƠNG (+)</b> (xảy ra sự <b>oxi hóa</b> anion/H<sub>2</sub>O hoặc cực dương tan).',
                '<b>Điện phân nóng chảy</b>: Dùng điều chế kim loại mạnh nhóm IA, IIA, Al (vd: 2Al<sub>2</sub>O<sub>3</sub> → 4Al + 3O<sub>2</sub>, dùng thêm <b>cryolite Na<sub>3</sub>AlF<sub>6</sub></b> để hạ t°<sub>nc</sub> từ 2050°C xuống ~900°C, tăng độ dẫn điện và tạo lớp nổi bảo vệ Al lỏng).',
                '<b>Thứ tự điện phân dung dịch (điện cực trơ)</b>:<br>• Tại <b>Cathode (−)</b>: Ion có E° lớn hơn (tính oxi hóa mạnh hơn) bị khử trước: Ag<sup>+</sup> &gt; Fe<sup>3+</sup> &gt; Cu<sup>2+</sup> &gt; H<sup>+</sup> &gt; Fe<sup>2+</sup> &gt; Zn<sup>2+</sup> &gt; H<sub>2</sub>O (2H<sub>2</sub>O + 2e → H<sub>2</sub>↑ + 2OH<sup>−</sup>). Các ion K<sup>+</sup>, Na<sup>+</sup>, Ca<sup>2+</sup>, Ba<sup>2+</sup>, Mg<sup>2+</sup>, Al<sup>3+</sup> <b>không bị điện phân trong dung dịch</b>.<br>• Tại <b>Anode (+)</b>: Anion có tính khử mạnh hơn bị oxi hóa trước: S<sup>2−</sup> &gt; I<sup>−</sup> &gt; Br<sup>−</sup> &gt; Cl<sup>−</sup> &gt; OH<sup>−</sup> &gt; H<sub>2</sub>O (2H<sub>2</sub>O → O<sub>2</sub>↑ + 4H<sup>+</sup> + 4e). Các gốc có oxygen (SO<sub>4</sub><sup>2−</sup>, NO<sub>3</sub><sup>−</sup>, CO<sub>3</sub><sup>2−</sup>, PO<sub>4</sub><sup>3−</sup>) và F<sup>−</sup> <b>không bị điện phân</b>.',
                '<b>Ứng dụng</b>: Tinh luyện đồng (anode là Cu thô tan ra, cathode là Cu tinh khiết), mạ điện (vật cần mạ gắn ở <b>cathode (−)</b>).'
              ]
            }
          ]
        },
        {
          id: 'c5-bay',
          title: '⚠️ Bẫy & Công thức Faraday',
          blocks: [
            {
              heading: 'Công thức & Bẫy cực hay nhầm',
              items: [
                '⚡ <b>Định luật Faraday</b>: <b>n<sub>e</sub> = (I · t) / F</b> (với F = 96500 C/mol; t tính bằng <b>giây</b>). Khối lượng chất thu được: <b>m = (A · I · t) / (n · F)</b>.',
                '⚠️ <b>Nhớ câu thần chú không bao giờ nhầm cực</b>: <b>An-O</b> (Anode luôn xảy ra Oxi hóa) – <b>Ca-K</b> (Cathode luôn xảy ra Khử) — đúng cho <b>CẢ Pin lẫn Điện phân</b>! Chỉ khác dấu cực: Pin thì Anode (−), Điện phân thì Anode (+).',
                '⚠️ Điện phân dung dịch <b>NaCl có màng ngăn</b> thu NaOH + H<sub>2</sub> + Cl<sub>2</sub>; <b>không có màng ngăn</b> thu nước Javel (NaCl + NaClO).'
              ]
            }
          ]
        }
      ]
    },

    'Chương 6: Đại cương về kim loại': {
      num: 6,
      short: 'Đại cương kim loại',
      badge: 'Vô cơ 12',
      accent: 'slate',
      summary: 'Liên kết kim loại, tính chất vật lí chung & riêng, tính chất hóa học, tách kim loại, hợp kim và ăn mòn kim loại.',
      lessons: [
        {
          id: 'c6-vl',
          title: '1. Cấu tạo & Tính chất vật lí',
          blocks: [
            {
              heading: 'Liên kết kim loại & 4 tính chất vật lí chung',
              items: [
                '<b>Liên kết kim loại</b>: Hình thành do lực hút tĩnh điện giữa các <b>electron hóa trị tự do</b> và các <b>ion dương kim loại</b> ở nút mạng tinh thể.',
                '<b>4 tính chất vật lí chung</b> (đều do <b>electron tự do</b> quyết định): <b>Tính dẻo, tính dẫn điện, tính dẫn nhiệt, ánh kim</b>.',
                '<b>Các kỉ lục vật lí cần thuộc</b>:<br>• Dẻo nhất: <b>Au</b><br>• Dẫn điện & dẫn nhiệt tốt nhất: <b>Ag &gt; Cu &gt; Au &gt; Al &gt; Fe</b><br>• Nhẹ nhất: <b>Li</b> (0,53 g/cm³); Nặng nhất: <b>Os</b><br>• Cứng nhất: <b>Cr</b> (rạch được thủy tinh); Mềm nhất: <b>Cs</b><br>• t°<sub>nc</sub> thấp nhất: <b>Hg</b> (−39°C, lỏng ở t° thường); cao nhất: <b>W</b> (3410°C, làm dây tóc bóng đèn).'
              ]
            }
          ]
        },
        {
          id: 'c6-hh',
          title: '2. Tính chất hóa học',
          blocks: [
            {
              heading: 'Tính khử chung (M → Mⁿ⁺ + ne)',
              items: [
                '<b>Với phi kim</b>: O<sub>2</sub> (trừ Au, Pt), Cl<sub>2</sub> (đưa Fe lên FeCl<sub>3</sub>), S (đưa Fe lên FeS; riêng <b>Hg + S xảy ra ngay ở t° thường</b> → dùng bột S thu hồi thủy ngân rơi vỡ).',
                '<b>Với nước</b>: Kim loại nhóm IA (Li, Na, K...) và Ca, Sr, Ba tác dụng mạnh ở t° thường tạo kiềm + H<sub>2</sub>↑.',
                '<b>Với dung dịch HCl, H<sub>2</sub>SO<sub>4</sub> loãng</b>: Kim loại có E° &lt; 0 (trước H) giải phóng H<sub>2</sub>, đưa Fe lên <b>Fe<sup>2+</sup></b>.',
                '<b>Với H<sub>2</sub>SO<sub>4</sub> đặc, HNO<sub>3</sub></b>: Oxi hóa hầu hết kim loại (trừ Au, Pt) lên số oxi hóa cao nhất (Fe → Fe<sup>3+</sup>). Riêng <b>Al, Fe, Cr bị thụ động hóa</b> trong H<sub>2</sub>SO<sub>4</sub> đặc nguội và HNO<sub>3</sub> đặc nguội.',
                '<b>Với dung dịch muối</b>: Kim loại mạnh hơn (không tan trong nước) đẩy kim loại yếu hơn ra khỏi dung dịch muối.'
              ]
            }
          ]
        },
        {
          id: 'c6-tach',
          title: '3. Tách kim loại & Hợp kim',
          blocks: [
            {
              heading: '3 phương pháp tách kim loại',
              items: [
                '<b>1. Điện phân nóng chảy</b>: Kim loại hoạt động mạnh (nhóm IA, IIA, Al): NaCl<sub>(nc)</sub>, MgCl<sub>2(nc)</sub>, Al<sub>2</sub>O<sub>3(nc)</sub>.',
                '<b>2. Nhiệt luyện</b>: Kim loại trung bình và yếu (sau Al: Zn, Fe, Sn, Pb, Cu...) — khử oxide bằng <b>C, CO, H<sub>2</sub>, Al</b> ở nhiệt độ cao (vd: Fe<sub>2</sub>O<sub>3</sub> + 3CO → 2Fe + 3CO<sub>2</sub>).',
                '<b>3. Thủy luyện</b>: Kim loại yếu (Cu, Ag, Au...) — hòa tan quặng rồi dùng kim loại mạnh hơn (như Fe, Zn) đẩy kim loại yếu ra khỏi dung dịch muối.',
                '<b>Hợp kim</b>: Vật liệu kim loại chứa kim loại cơ bản và một số kim loại/phi kim khác. Thường <b>cứng hơn</b> nhưng <b>dẫn điện, dẫn nhiệt kém hơn</b> và t°<sub>nc</sub> thấp hơn kim loại nguyên chất. Ví dụ: Gang (Fe + 2–5% C), Thép (Fe + &lt;2% C), Inox (Fe–Cr–Ni), Duralumin (Al–Cu–Mg–Mn).'
              ]
            }
          ]
        },
        {
          id: 'c6-anmon',
          title: '4. Ăn mòn & Bảo vệ kim loại',
          blocks: [
            {
              heading: 'Ăn mòn hóa học vs Ăn mòn điện hóa',
              items: [
                '<b>Ăn mòn hóa học</b>: Kim loại phản ứng trực tiếp với chất oxi hóa trong môi trường, <b>không phát sinh dòng điện</b>.',
                '<b>Ăn mòn điện hóa</b>: Phải thỏa đồng thời <b>3 điều kiện</b>:<br>① Có ít nhất <b>2 điện cực khác bản chất</b> (2 kim loại khác nhau, hoặc kim loại – phi kim như Fe–C).<br>② Hai điện cực <b>tiếp xúc trực tiếp hoặc gián tiếp</b> qua dây dẫn.<br>③ Cùng tiếp xúc với <b>dung dịch chất điện li</b> (kể cả không khí ẩm).<br>→ Kim loại mạnh hơn làm <b>anode (−) bị ăn mòn</b>!',
                '<b>Bảo vệ kim loại</b>:<br>• <i>Phủ bề mặt</i>: Sơn, mạ, bôi dầu mỡ.<br>• <i>Phương pháp điện hóa (hy sinh)</i>: Gắn kim loại hoạt động mạnh hơn vào vật cần bảo vệ — vd: gắn tấm <b>Zn</b> vào vỏ tàu biển bằng thép (Zn làm anode bị ăn mòn thay cho Fe).'
              ]
            }
          ]
        }
      ]
    },

    'Chương 7: Nguyên tố nhóm IA và IIA': {
      num: 7,
      short: 'Nhóm IA & IIA',
      badge: 'Vô cơ 12',
      accent: 'cyan',
      summary: 'Kim loại kiềm (IA), NaOH – NaHCO₃ – Na₂CO₃ (quy trình Solvay), kim loại kiềm thổ (IIA), nước cứng và cách làm mềm.',
      lessons: [
        {
          id: 'c7-ia',
          title: '1. Nhóm IA (Kim loại kiềm)',
          blocks: [
            {
              heading: 'Đơn chất & Màu ngọn lửa',
              items: [
                'Gồm Li, Na, K, Rb, Cs (cấu hình lớp ngoài <b>ns<sup>1</sup></b>, số oxi hóa duy nhất <b>+1</b>). Mạng lập phương tâm khối (rỗng) → <b>mềm, nhẹ, t°<sub>nc</sub> thấp</b>.',
                'Tính khử rất mạnh, tăng dần từ Li → Cs. Bảo quản Na, K bằng cách <b>ngâm trong dầu hỏa</b>.',
                '<b>Nhận biết ion bằng màu ngọn lửa</b>: <b>Li<sup>+</sup></b> (đỏ tía), <b>Na<sup>+</sup></b> (vàng), <b>K<sup>+</sup></b> (tím nhạt).'
              ]
            },
            {
              heading: 'Hợp chất quan trọng của Sodium',
              items: [
                '<b>NaOH (xút ăn da)</b>: Base mạnh, hút ẩm mạnh, ăn mòn da. Điều chế bằng điện phân dung dịch NaCl có màng ngăn.',
                '<b>NaHCO<sub>3</sub> (baking soda / thuốc muối)</b>: Tính <b>lưỡng tính</b> (tác dụng cả HCl và NaOH), kém bền nhiệt (2NaHCO<sub>3</sub> → Na<sub>2</sub>CO<sub>3</sub> + CO<sub>2</sub> + H<sub>2</sub>O). Dùng làm bột nở, thuốc giảm đau dạ dày (trung hòa HCl dư).',
                '<b>Na<sub>2</sub>CO<sub>3</sub> (soda)</b>: Môi trường kiềm (pH &gt; 7 do thủy phân CO<sub>3</sub><sup>2−</sup>), bền nhiệt, dùng làm mềm nước cứng, sản xuất thủy tinh.',
                '<b>Quy trình Solvay</b>: NaCl + NH<sub>3</sub> + CO<sub>2</sub> + H<sub>2</sub>O ⇌ NaHCO<sub>3</sub>↓ + NH<sub>4</sub>Cl; sau đó nung NaHCO<sub>3</sub> thu Na<sub>2</sub>CO<sub>3</sub> (tuần hoàn lại CO<sub>2</sub> và NH<sub>3</sub>).'
              ]
            }
          ]
        },
        {
          id: 'c7-iia',
          title: '2. Nhóm IIA (Kim loại kiềm thổ)',
          blocks: [
            {
              heading: 'Đơn chất & Độ bền nhiệt / Độ tan',
              items: [
                'Gồm Be, Mg, Ca, Sr, Ba (cấu hình <b>ns<sup>2</sup></b>, số oxi hóa <b>+2</b>). Tính khử mạnh, tăng từ Be → Ba.',
                '<b>Phản ứng với nước</b>: Be <b>không</b> phản ứng; Mg phản ứng rất chậm ở t° thường, nhanh hơn khi đun nóng; Ca, Sr, Ba phản ứng mạnh ở t° thường tạo M(OH)<sub>2</sub> + H<sub>2</sub>↑.',
                '<b>Màu ngọn lửa</b>: <b>Ca<sup>2+</sup></b> (đỏ cam), <b>Sr<sup>2+</sup></b> (đỏ son), <b>Ba<sup>2+</sup></b> (lục vàng).',
                '<b>Độ tan biến đổi ngược chiều cần nhớ</b>:<br>• Hydroxide M(OH)<sub>2</sub>: <b>Tăng dần</b> từ Mg(OH)<sub>2</sub> (↓) → Ca(OH)<sub>2</sub> (ít tan) → Ba(OH)<sub>2</sub> (tan tốt).<br>• Muối sulfate MSO<sub>4</sub>: <b>Giảm dần</b> từ MgSO<sub>4</sub> (tan) → CaSO<sub>4</sub> (ít tan) → SrSO<sub>4</sub>, BaSO<sub>4</sub> (↓ không tan cả trong acid).',
                '<b>Nhiệt phân muối carbonate & nitrate</b>: MCO<sub>3</sub> → MO + CO<sub>2</sub>; M(NO<sub>3</sub>)<sub>2</sub> → MO + 2NO<sub>2</sub> + ½O<sub>2</sub> (độ bền nhiệt tăng từ Mg → Ba).'
              ]
            }
          ]
        },
        {
          id: 'c7-nuoccung',
          title: '3. Nước cứng & Cách làm mềm',
          blocks: [
            {
              heading: 'Phân loại & Phương pháp làm mềm',
              items: [
                '<b>Nước cứng</b>: Chứa nhiều ion <b>Ca<sup>2+</sup></b> và <b>Mg<sup>2+</sup></b>.',
                '• <b>Tạm thời</b>: Chứa anion <b>HCO<sub>3</sub><sup>−</sup></b>.<br>• <b>Vĩnh cửu</b>: Chứa anion <b>Cl<sup>−</sup>, SO<sub>4</sub><sup>2−</sup></b>.<br>• <b>Toàn phần</b>: Chứa cả HCO<sub>3</sub><sup>−</sup> và Cl<sup>−</sup> / SO<sub>4</sub><sup>2−</sup>.',
                '<b>Cách làm mềm (giảm nồng độ Ca<sup>2+</sup>, Mg<sup>2+</sup>)</b>:<br>• <i>Chỉ cho nước cứng tạm thời</i>: <b>Đun sôi</b> (Ca(HCO<sub>3</sub>)<sub>2</sub> → CaCO<sub>3</sub>↓ + CO<sub>2</sub> + H<sub>2</sub>O), hoặc dùng <b>Ca(OH)<sub>2</sub> vừa đủ</b>, NaOH.<br>• <i>Cho MỌI loại nước cứng (tạm thời, vĩnh cửu, toàn phần)</i>: Dùng <b>Na<sub>2</sub>CO<sub>3</sub></b>, <b>Na<sub>3</sub>PO<sub>4</sub></b> (phương pháp kết tủa) hoặc <b>nhựa trao đổi ion</b>.'
              ]
            }
          ]
        },
        {
          id: 'c7-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Bẫy hay gặp ở Chương 7',
              items: [
                '⚠️ <b>Thạch cao</b>: Sống (CaSO<sub>4</sub>·2H<sub>2</sub>O), Nung (CaSO<sub>4</sub>·H<sub>2</sub>O hoặc CaSO<sub>4</sub>·0,5H<sub>2</sub>O — dùng đúc tượng, bó bột), Khan (CaSO<sub>4</sub>).',
                '⚠️ <b>Thứ tự phản ứng khi sục CO<sub>2</sub> vào Ca(OH)<sub>2</sub> / Ba(OH)<sub>2</sub></b>: Ban đầu tạo kết tủa cực đại (CO<sub>3</sub><sup>2−</sup>), tiếp tục sục dư thì kết tủa tan dần tạo muối tan HCO<sub>3</sub><sup>−</sup>.',
                '⚠️ <b>Không dùng HCl hay H<sub>2</sub>SO<sub>4</sub></b> để làm mềm nước cứng vì không làm giảm nồng độ Ca<sup>2+</sup>, Mg<sup>2+</sup>.'
              ]
            }
          ]
        }
      ]
    },

    'Chương 8: Kim loại chuyển tiếp & Phức chất': {
      num: 8,
      short: 'KL chuyển tiếp & Phức chất',
      badge: 'Vô cơ 12',
      accent: 'rose',
      summary: 'Kim loại chuyển tiếp dãy thứ nhất (3d: Sc → Cu), chuẩn độ Fe²⁺ bằng KMnO₄, cấu tạo – dạng hình học và phản ứng phức chất.',
      lessons: [
        {
          id: 'c8-klct',
          title: '1. Kim loại chuyển tiếp dãy 1',
          blocks: [
            {
              heading: 'Cấu hình electron & Đặc điểm chung',
              items: [
                'Gồm 9 nguyên tố từ <b>Sc (Z=21) đến Cu (Z=29)</b> (lưu ý: theo IUPAC, Zn không có phân lớp d chưa bão hòa ở dạng nguyên tử và ion Zn<sup>2+</sup> nên thường tách riêng).',
                '<b>2 cấu hình electron đặc biệt (bán bão hòa & bão hòa 3d)</b>:<br>• <b>Cr (Z=24)</b>: [Ar]3d<sup>5</sup>4s<sup>1</sup><br>• <b>Cu (Z=29)</b>: [Ar]3d<sup>10</sup>4s<sup>1</sup>',
                '<b>Đặc điểm nổi bật</b>: Nhiệt độ nóng chảy cao, khối lượng riêng lớn, độ cứng cao (hơn hẳn nhóm IA, IIA); có <b>nhiều trạng thái oxi hóa</b> (vd: Mn từ +2 đến +7; Cr: +2, +3, +6; Fe: +2, +3); hợp chất và ion trong dung dịch thường <b>có màu sắc đặc trưng</b> và đóng vai trò xúc tác tốt.'
              ]
            },
            {
              heading: 'Chuẩn độ Fe²⁺ bằng dung dịch KMnO₄',
              items: [
                '<b>Phương trình ion</b> (môi trường H<sub>2</sub>SO<sub>4</sub> loãng dư):<br>5Fe<sup>2+</sup> + MnO<sub>4</sub><sup>−</sup> + 8H<sup>+</sup> → 5Fe<sup>3+</sup> + Mn<sup>2+</sup> + 4H<sub>2</sub>O',
                '<b>Điểm tương đương</b>: Dung dịch trong bình tam giác chuyển từ không màu/vàng nhạt sang <b>màu hồng nhạt bền trong ~20 giây</b> (KMnO<sub>4</sub> tự làm chất chỉ thị).',
                '<b>Công thức tính nhanh</b>: <b>n<sub>Fe²⁺</sub> = 5 · n<sub>KMnO₄</sub></b> → C<sub>M(Fe²⁺)</sub> · V<sub>Fe²⁺</sub> = 5 · C<sub>M(KMnO₄)</sub> · V<sub>KMnO₄</sub>.',
                '<b>Lưu ý</b>: Không dùng HCl để acid hóa vì Cl<sup>−</sup> bị KMnO<sub>4</sub> oxi hóa thành Cl<sub>2</sub> gây sai số.'
              ]
            }
          ]
        },
        {
          id: 'c8-phuc',
          title: '2. Sơ lược về Phức chất',
          blocks: [
            {
              heading: 'Cấu tạo, Nguyên tử trung tâm & Phối tử',
              items: [
                '<b>Phức chất</b> gồm <b>nguyên tử trung tâm (M)</b> (thường là cation kim loại chuyển tiếp có orbital trống nhận cặp e) và các <b>phối tử (L)</b> (phân tử/anion có cặp e hóa trị riêng cho để tạo <b>liên kết cho – nhận</b>).',
                '<b>Phối tử hay gặp</b>: H<sub>2</sub>O (<i>aqua</i>), NH<sub>3</sub> (<i>ammine</i>), Cl<sup>−</sup> (<i>chloro</i>), OH<sup>−</sup> (<i>hydroxo</i>), CN<sup>−</sup> (<i>cyano</i>).',
                '<b>Số phối trí</b> = tổng số liên kết cho – nhận giữa M và các phối tử (phổ biến nhất là <b>4</b> và <b>6</b>).',
                '<b>Dạng hình học thường gặp</b>:<br>• Số phối trí <b>4</b>: <b>Tứ diện</b> (vd: [CoCl<sub>4</sub>]<sup>2−</sup>, [Zn(OH)<sub>4</sub>]<sup>2−</sup>) hoặc <b>Vuông phẳng</b> (vd: [PtCl<sub>4</sub>]<sup>2−</sup>, [PtCl<sub>2</sub>(NH<sub>3</sub>)<sub>2</sub>]).<br>• Số phối trí <b>6</b>: <b>Bát diện</b> (vd: [Cu(H<sub>2</sub>O)<sub>6</sub>]<sup>2+</sup>, [Fe(H<sub>2</sub>O)<sub>6</sub>]<sup>3+</sup>, [Co(NH<sub>3</sub>)<sub>6</sub>]<sup>3+</sup>).'
              ]
            },
            {
              heading: 'Phản ứng tạo phức & Thay thế phối tử (hay thi!)',
              items: [
                '<b>Phức aqua của Cu<sup>2+</sup></b>: Muối CuSO<sub>4</sub> khan (trắng) tan vào nước tạo <b>[Cu(H<sub>2</sub>O)<sub>6</sub>]<sup>2+</sup> màu xanh lam</b>.',
                '<b>Thế phối tử H<sub>2</sub>O bằng NH<sub>3</sub></b>: Nhỏ từ từ NH<sub>3</sub> vào CuSO<sub>4</sub> → ban đầu xuất hiện kết tủa xanh nhạt Cu(OH)<sub>2</sub>, sau đó kết tủa tan tạo dung dịch phức <b>[Cu(NH<sub>3</sub>)<sub>4</sub>(H<sub>2</sub>O)<sub>2</sub>]<sup>2+</sup> màu xanh thẫm</b>.',
                '<b>Thế phối tử H<sub>2</sub>O bằng Cl<sup>−</sup></b>: Thêm HCl đặc vào dung dịch CuSO<sub>4</sub> (xanh lam) → chuyển sang phức <b>[CuCl<sub>4</sub>]<sup>2−</sup> màu vàng</b> (hỗn hợp trung gian có màu xanh lá cây).'
              ]
            }
          ]
        },
        {
          id: 'c8-bay',
          title: '⚠️ Bẫy & Mẹo nhanh',
          blocks: [
            {
              heading: 'Chốt nhanh bẫy Chương 8',
              items: [
                '⚠️ <b>Xác định điện tích phức & số oxi hóa M</b>: Tổng điện tích cầu nội = (số oxi hóa của M) + Σ(điện tích các phối tử). Ví dụ: [Fe(CN)<sub>6</sub>]<sup>3−</sup> → x + 6(−1) = −3 ⇒ Fe có số oxi hóa <b>+3</b>.',
                '⚠️ <b>Viết cấu hình ion kim loại chuyển tiếp</b>: Bắt buộc <b>bớt electron ở phân lớp 4s trước, rồi mới tới 3d</b>! Ví dụ: Fe ([Ar]3d<sup>6</sup>4s<sup>2</sup>) → Fe<sup>2+</sup>: [Ar]3d<sup>6</sup>; Fe<sup>3+</sup>: [Ar]3d<sup>5</sup>.',
                '⚠️ Trong dung dịch nước, ion kim loại chuyển tiếp không tồn tại trần mà luôn ở dạng <b>phức chất aqua</b> (thường [M(H<sub>2</sub>O)<sub>6</sub>]<sup>n+</sup>).'
              ]
            }
          ]
        }
      ]
    }
  };

  const CHAPTER_ORDER = Object.keys(CHAPTER_THEORY_DATA);

  const ACCENT_MAP = {
    amber:   { ring: 'border-amber-200 dark:border-amber-800/70', bg: 'from-amber-50 to-orange-50/70 dark:from-amber-950/35 dark:to-slate-900', pill: 'bg-amber-600 text-white', tag: 'bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200' },
    emerald: { ring: 'border-emerald-200 dark:border-emerald-800/70', bg: 'from-emerald-50 to-teal-50/70 dark:from-emerald-950/35 dark:to-slate-900', pill: 'bg-emerald-600 text-white', tag: 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-800 dark:text-emerald-200' },
    indigo:  { ring: 'border-indigo-200 dark:border-indigo-800/70', bg: 'from-indigo-50 to-blue-50/70 dark:from-indigo-950/35 dark:to-slate-900', pill: 'bg-indigo-600 text-white', tag: 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-800 dark:text-indigo-200' },
    purple:  { ring: 'border-purple-200 dark:border-purple-800/70', bg: 'from-purple-50 to-fuchsia-50/70 dark:from-purple-950/35 dark:to-slate-900', pill: 'bg-purple-600 text-white', tag: 'bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-200' },
    blue:    { ring: 'border-blue-200 dark:border-blue-800/70', bg: 'from-blue-50 to-sky-50/70 dark:from-blue-950/35 dark:to-slate-900', pill: 'bg-blue-600 text-white', tag: 'bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-200' },
    slate:   { ring: 'border-slate-300 dark:border-slate-700', bg: 'from-slate-50 to-zinc-50/70 dark:from-slate-800/60 dark:to-slate-900', pill: 'bg-slate-700 text-white', tag: 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100' },
    cyan:    { ring: 'border-cyan-200 dark:border-cyan-800/70', bg: 'from-cyan-50 to-sky-50/70 dark:from-cyan-950/35 dark:to-slate-900', pill: 'bg-cyan-600 text-white', tag: 'bg-cyan-100 dark:bg-cyan-900/50 text-cyan-800 dark:text-cyan-200' },
    rose:    { ring: 'border-rose-200 dark:border-rose-800/70', bg: 'from-rose-50 to-pink-50/70 dark:from-rose-950/35 dark:to-slate-900', pill: 'bg-rose-600 text-white', tag: 'bg-rose-100 dark:bg-rose-900/50 text-rose-800 dark:text-rose-200' }
  };

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  // Persist collapsed state & active lesson per chapter in memory
  const uiState = {
    collapsed: false,
    lessonIdxByChapter: {}
  };

  function buildLessonBodyHtml(lesson) {
    if (!lesson || !Array.isArray(lesson.blocks)) return '';
    return lesson.blocks.map(b => `
      <div class="rounded-xl bg-white/90 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/70 p-3.5 space-y-2">
        <div class="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">${esc(b.heading)}</div>
        <ul class="space-y-1.5 text-xs sm:text-[13px] leading-relaxed text-slate-700 dark:text-slate-200 list-disc pl-4">
          ${b.items.map(it => `<li>${it}</li>`).join('')}
        </ul>
      </div>
    `).join('');
  }

  function renderInlineBox(containerEl, selectedChapter, opts) {
    if (!containerEl) return;
    const onSelectChapter = opts && typeof opts.onSelectChapter === 'function' ? opts.onSelectChapter : null;
    const onJumpToExercises = opts && typeof opts.onJumpToExercises === 'function' ? opts.onJumpToExercises : null;
    const data = CHAPTER_THEORY_DATA[selectedChapter];

    // If "Tất cả chuyên đề" (or non-Hóa-12 chapter), show compact 8-chapter quick theory picker
    if (!data) {
      containerEl.innerHTML = `
        <div class="bg-gradient-to-r from-indigo-50/90 via-blue-50/80 to-emerald-50/80 dark:from-indigo-950/35 dark:via-slate-900 dark:to-emerald-950/25 rounded-2xl p-3.5 sm:p-4 border border-indigo-200/80 dark:border-indigo-800/60 space-y-2.5">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-base">📖</span>
              <div>
                <div class="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100">Lý thuyết cơ bản Hóa 12 trước khi làm bài tập</div>
                <div class="text-[11px] text-slate-600 dark:text-slate-400">Chọn nhanh 1 trong 8 chương bên dưới để đọc tóm tắt trọng tâm ngay phía trên bài tập:</div>
              </div>
            </div>
          </div>
          <div class="flex flex-wrap gap-1.5">
            ${CHAPTER_ORDER.map(ch => {
              const info = CHAPTER_THEORY_DATA[ch];
              return `<button type="button" data-theory-pick="${esc(ch)}" class="px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-indigo-400 dark:hover:border-indigo-500 text-slate-800 dark:text-slate-100 shadow-xs transition">
                <span class="font-extrabold text-indigo-600 dark:text-indigo-400">C${info.num}.</span> ${esc(info.short)}
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
      containerEl.querySelectorAll('[data-theory-pick]').forEach(btn => {
        btn.addEventListener('click', () => {
          uiState.collapsed = false;
          if (onSelectChapter) onSelectChapter(btn.dataset.theoryPick);
          else openModal(btn.dataset.theoryPick);
        });
      });
      return;
    }

    const theme = ACCENT_MAP[data.accent] || ACCENT_MAP.indigo;
    const activeIdx = Math.min(uiState.lessonIdxByChapter[selectedChapter] || 0, data.lessons.length - 1);
    const activeLesson = data.lessons[activeIdx];

    containerEl.innerHTML = `
      <div class="bg-gradient-to-br ${theme.bg} rounded-2xl p-3.5 sm:p-4 border ${theme.ring} shadow-sm space-y-3">
        <div class="flex flex-wrap items-start justify-between gap-2">
          <div class="min-w-0 flex-1">
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full ${theme.tag}">📖 Lý thuyết cơ bản • Chương ${data.num}</span>
              <span class="text-[10px] font-semibold text-slate-500 dark:text-slate-400">${data.lessons.length} mục trọng tâm</span>
            </div>
            <h3 class="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100 mt-1">${esc(selectedChapter)}</h3>
            <p class="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 mt-0.5">${esc(data.summary)}</p>
          </div>
          <div class="flex items-center gap-1.5 shrink-0">
            <button type="button" id="btn-theory-toggle-collapse" class="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-white/90 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition">
              ${uiState.collapsed ? 'Mở lý thuyết ▼' : 'Thu gọn ▲'}
            </button>
          </div>
        </div>

        <div id="chapter-theory-body" class="${uiState.collapsed ? 'hidden' : 'space-y-3'}">
          <div class="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            ${data.lessons.map((ls, idx) => `
              <button type="button" data-theory-lesson="${idx}" class="shrink-0 px-3 py-1.5 rounded-xl text-[11px] sm:text-xs font-bold border transition ${idx === activeIdx ? `${theme.pill} border-transparent shadow-sm` : 'bg-white/85 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-slate-400'}">
                ${esc(ls.title)}
              </button>
            `).join('')}
          </div>

          <div class="space-y-2.5">
            ${buildLessonBodyHtml(activeLesson)}
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div class="flex items-center gap-1.5">
              ${activeIdx > 0 ? `<button type="button" data-theory-nav="${activeIdx - 1}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">← Mục trước</button>` : ''}
              ${activeIdx < data.lessons.length - 1 ? `<button type="button" data-theory-nav="${activeIdx + 1}" class="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200">Mục tiếp →</button>` : ''}
            </div>
            <button type="button" id="btn-theory-jump-ex" class="px-3 py-1.5 rounded-xl text-xs font-bold ${theme.pill} shadow-sm hover:opacity-95 transition">
              🎯 Bắt đầu làm bài tập bên dưới ↓
            </button>
          </div>
        </div>
      </div>
    `;

    containerEl.querySelector('#btn-theory-toggle-collapse')?.addEventListener('click', () => {
      uiState.collapsed = !uiState.collapsed;
      renderInlineBox(containerEl, selectedChapter, opts);
    });
    containerEl.querySelectorAll('[data-theory-lesson]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.lessonIdxByChapter[selectedChapter] = Number(btn.dataset.theoryLesson) || 0;
        renderInlineBox(containerEl, selectedChapter, opts);
      });
    });
    containerEl.querySelectorAll('[data-theory-nav]').forEach(btn => {
      btn.addEventListener('click', () => {
        uiState.lessonIdxByChapter[selectedChapter] = Number(btn.dataset.theoryNav) || 0;
        renderInlineBox(containerEl, selectedChapter, opts);
      });
    });
    containerEl.querySelector('#btn-theory-jump-ex')?.addEventListener('click', () => {
      if (onJumpToExercises) onJumpToExercises();
      else {
        const listEl = document.getElementById('chapters-list');
        if (listEl) listEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }

  function closeModal() {
    const el = document.getElementById('chapter-theory-modal');
    if (el) el.remove();
  }

  function openModal(chapterCanonical, callbacks) {
    closeModal();
    const data = CHAPTER_THEORY_DATA[chapterCanonical];
    if (!data) return;
    const theme = ACCENT_MAP[data.accent] || ACCENT_MAP.indigo;
    let activeIdx = Math.min(uiState.lessonIdxByChapter[chapterCanonical] || 0, data.lessons.length - 1);

    const overlay = document.createElement('div');
    overlay.id = 'chapter-theory-modal';
    overlay.className = 'fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5';

    const renderContent = () => {
      const activeLesson = data.lessons[activeIdx];
      overlay.innerHTML = `
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl max-h-[88vh] flex flex-col overflow-hidden">
          <div class="p-4 border-b border-slate-200 dark:border-slate-800 bg-gradient-to-r ${theme.bg} flex items-start justify-between gap-3">
            <div>
              <span class="text-[10px] font-extrabold uppercase tracking-wide px-2 py-0.5 rounded-full ${theme.tag}">📖 Lý thuyết cơ bản • Chương ${data.num}</span>
              <h3 class="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100 mt-1">${esc(chapterCanonical)}</h3>
            </div>
            <button type="button" id="btn-close-theory-modal" class="w-8 h-8 rounded-xl bg-white/85 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 font-bold hover:bg-slate-100 dark:hover:bg-slate-700 shrink-0">✕</button>
          </div>

          <div class="px-4 pt-3 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            ${data.lessons.map((ls, idx) => `
              <button type="button" data-modal-lesson="${idx}" class="shrink-0 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${idx === activeIdx ? `${theme.pill} border-transparent` : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'}">
                ${esc(ls.title)}
              </button>
            `).join('')}
          </div>

          <div class="p-4 overflow-y-auto space-y-2.5 flex-1">
            ${buildLessonBodyHtml(activeLesson)}
          </div>

          <div class="p-3.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/90 flex flex-wrap items-center justify-end gap-2">
            ${callbacks && callbacks.onPractice ? `<button type="button" id="btn-modal-theory-practice" class="px-3.5 py-2 rounded-xl text-xs font-bold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-blue-400">📝 Vào luyện bài tập</button>` : ''}
            ${callbacks && callbacks.onExam ? `<button type="button" id="btn-modal-theory-exam" class="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white">⚡ Thi thử chương này</button>` : ''}
            <button type="button" id="btn-modal-theory-done" class="px-3.5 py-2 rounded-xl text-xs font-bold ${theme.pill}">Đã hiểu</button>
          </div>
        </div>
      `;

      overlay.querySelector('#btn-close-theory-modal')?.addEventListener('click', closeModal);
      overlay.querySelector('#btn-modal-theory-done')?.addEventListener('click', closeModal);
      overlay.querySelectorAll('[data-modal-lesson]').forEach(btn => {
        btn.addEventListener('click', () => {
          activeIdx = Number(btn.dataset.modalLesson) || 0;
          uiState.lessonIdxByChapter[chapterCanonical] = activeIdx;
          renderContent();
        });
      });
      overlay.querySelector('#btn-modal-theory-practice')?.addEventListener('click', () => {
        closeModal();
        if (callbacks && callbacks.onPractice) callbacks.onPractice(chapterCanonical);
      });
      overlay.querySelector('#btn-modal-theory-exam')?.addEventListener('click', () => {
        closeModal();
        if (callbacks && callbacks.onExam) callbacks.onExam(chapterCanonical);
      });
    };

    renderContent();
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeModal();
    });
    document.body.appendChild(overlay);
  }

  window.Hoa12Theory = {
    DATA: CHAPTER_THEORY_DATA,
    ORDER: CHAPTER_ORDER,
    hasChapter: (ch) => Boolean(CHAPTER_THEORY_DATA[ch]),
    renderInlineBox,
    openModal,
    closeModal
  };
})();
