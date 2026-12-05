// ÜRETİLDİ: node scripts/atessu-yan-uret.mjs — elle düzenleme
import type { AtesSuBolum } from './atesSuBolumler';
import y_yan_kuru_1 from '../../../../veri/atessu/yan/yan-kuru-1.json';
import y_yan_kuru_4 from '../../../../veri/atessu/yan/yan-kuru-4.json';
import y_yan_kuru_7 from '../../../../veri/atessu/yan/yan-kuru-7.json';
import y_yan_kuru_10 from '../../../../veri/atessu/yan/yan-kuru-10.json';
import y_yan_kuru_13 from '../../../../veri/atessu/yan/yan-kuru-13.json';
import y_yan_kuru_16 from '../../../../veri/atessu/yan/yan-kuru-16.json';
import y_yan_kuru_19 from '../../../../veri/atessu/yan/yan-kuru-19.json';
import y_yan_kuru_22 from '../../../../veri/atessu/yan/yan-kuru-22.json';
import y_yan_kuru_25 from '../../../../veri/atessu/yan/yan-kuru-25.json';
import y_yan_kuru_28 from '../../../../veri/atessu/yan/yan-kuru-28.json';
import y_yan_kuru_31 from '../../../../veri/atessu/yan/yan-kuru-31.json';
import y_yan_kuru_34 from '../../../../veri/atessu/yan/yan-kuru-34.json';
import y_yan_kuru_37 from '../../../../veri/atessu/yan/yan-kuru-37.json';
import y_yan_kuru_40 from '../../../../veri/atessu/yan/yan-kuru-40.json';
import y_yan_kuru_43 from '../../../../veri/atessu/yan/yan-kuru-43.json';
import y_yan_kuru_46 from '../../../../veri/atessu/yan/yan-kuru-46.json';
import y_yan_kuru_49 from '../../../../veri/atessu/yan/yan-kuru-49.json';
import y_yan_kuru_52 from '../../../../veri/atessu/yan/yan-kuru-52.json';
import y_yan_kuru_55 from '../../../../veri/atessu/yan/yan-kuru-55.json';
import y_yan_kuru_58 from '../../../../veri/atessu/yan/yan-kuru-58.json';
import y_yan_kuru_61 from '../../../../veri/atessu/yan/yan-kuru-61.json';
import y_yan_kuru_64 from '../../../../veri/atessu/yan/yan-kuru-64.json';
import y_yan_kuru_67 from '../../../../veri/atessu/yan/yan-kuru-67.json';
import y_yan_kuru_70 from '../../../../veri/atessu/yan/yan-kuru-70.json';
import y_yan_kuru_73 from '../../../../veri/atessu/yan/yan-kuru-73.json';
import y_yan_kuru_76 from '../../../../veri/atessu/yan/yan-kuru-76.json';
import y_yan_kuru_79 from '../../../../veri/atessu/yan/yan-kuru-79.json';
import y_yan_kuru_82 from '../../../../veri/atessu/yan/yan-kuru-82.json';
import y_yan_kuru_85 from '../../../../veri/atessu/yan/yan-kuru-85.json';
import y_yan_kuru_88 from '../../../../veri/atessu/yan/yan-kuru-88.json';
import y_yan_kuru_91 from '../../../../veri/atessu/yan/yan-kuru-91.json';
import y_yan_kuru_94 from '../../../../veri/atessu/yan/yan-kuru-94.json';
import y_yan_kuru_97 from '../../../../veri/atessu/yan/yan-kuru-97.json';
import y_yan_kuru_100 from '../../../../veri/atessu/yan/yan-kuru-100.json';
import y_yan_kuru_103 from '../../../../veri/atessu/yan/yan-kuru-103.json';
import y_yan_kuru_106 from '../../../../veri/atessu/yan/yan-kuru-106.json';
import y_yan_kuru_109 from '../../../../veri/atessu/yan/yan-kuru-109.json';
import y_yan_kuru_112 from '../../../../veri/atessu/yan/yan-kuru-112.json';
import y_yan_kuru_115 from '../../../../veri/atessu/yan/yan-kuru-115.json';
import y_yan_kuru_118 from '../../../../veri/atessu/yan/yan-kuru-118.json';
import y_yan_kuru_121 from '../../../../veri/atessu/yan/yan-kuru-121.json';
import y_yan_kuru_124 from '../../../../veri/atessu/yan/yan-kuru-124.json';
import y_yan_kuru_127 from '../../../../veri/atessu/yan/yan-kuru-127.json';
import y_yan_kuru_130 from '../../../../veri/atessu/yan/yan-kuru-130.json';
import y_yan_kuru_133 from '../../../../veri/atessu/yan/yan-kuru-133.json';
import y_yan_kuru_136 from '../../../../veri/atessu/yan/yan-kuru-136.json';
import y_yan_kuru_139 from '../../../../veri/atessu/yan/yan-kuru-139.json';
import y_yan_magara_2 from '../../../../veri/atessu/yan/yan-magara-2.json';
import y_yan_magara_5 from '../../../../veri/atessu/yan/yan-magara-5.json';
import y_yan_magara_8 from '../../../../veri/atessu/yan/yan-magara-8.json';
import y_yan_magara_11 from '../../../../veri/atessu/yan/yan-magara-11.json';
import y_yan_magara_14 from '../../../../veri/atessu/yan/yan-magara-14.json';
import y_yan_magara_17 from '../../../../veri/atessu/yan/yan-magara-17.json';
import y_yan_magara_20 from '../../../../veri/atessu/yan/yan-magara-20.json';
import y_yan_magara_23 from '../../../../veri/atessu/yan/yan-magara-23.json';
import y_yan_magara_26 from '../../../../veri/atessu/yan/yan-magara-26.json';
import y_yan_magara_29 from '../../../../veri/atessu/yan/yan-magara-29.json';
import y_yan_magara_32 from '../../../../veri/atessu/yan/yan-magara-32.json';
import y_yan_magara_35 from '../../../../veri/atessu/yan/yan-magara-35.json';
import y_yan_magara_38 from '../../../../veri/atessu/yan/yan-magara-38.json';
import y_yan_magara_41 from '../../../../veri/atessu/yan/yan-magara-41.json';
import y_yan_magara_44 from '../../../../veri/atessu/yan/yan-magara-44.json';
import y_yan_magara_47 from '../../../../veri/atessu/yan/yan-magara-47.json';
import y_yan_magara_50 from '../../../../veri/atessu/yan/yan-magara-50.json';
import y_yan_magara_53 from '../../../../veri/atessu/yan/yan-magara-53.json';
import y_yan_magara_56 from '../../../../veri/atessu/yan/yan-magara-56.json';
import y_yan_magara_59 from '../../../../veri/atessu/yan/yan-magara-59.json';
import y_yan_magara_62 from '../../../../veri/atessu/yan/yan-magara-62.json';
import y_yan_magara_65 from '../../../../veri/atessu/yan/yan-magara-65.json';
import y_yan_magara_68 from '../../../../veri/atessu/yan/yan-magara-68.json';
import y_yan_magara_71 from '../../../../veri/atessu/yan/yan-magara-71.json';
import y_yan_magara_74 from '../../../../veri/atessu/yan/yan-magara-74.json';
import y_yan_magara_77 from '../../../../veri/atessu/yan/yan-magara-77.json';
import y_yan_magara_80 from '../../../../veri/atessu/yan/yan-magara-80.json';
import y_yan_magara_83 from '../../../../veri/atessu/yan/yan-magara-83.json';
import y_yan_magara_86 from '../../../../veri/atessu/yan/yan-magara-86.json';
import y_yan_magara_89 from '../../../../veri/atessu/yan/yan-magara-89.json';
import y_yan_magara_92 from '../../../../veri/atessu/yan/yan-magara-92.json';
import y_yan_magara_95 from '../../../../veri/atessu/yan/yan-magara-95.json';
import y_yan_magara_98 from '../../../../veri/atessu/yan/yan-magara-98.json';
import y_yan_magara_101 from '../../../../veri/atessu/yan/yan-magara-101.json';
import y_yan_magara_104 from '../../../../veri/atessu/yan/yan-magara-104.json';
import y_yan_magara_107 from '../../../../veri/atessu/yan/yan-magara-107.json';
import y_yan_magara_110 from '../../../../veri/atessu/yan/yan-magara-110.json';
import y_yan_magara_113 from '../../../../veri/atessu/yan/yan-magara-113.json';
import y_yan_magara_116 from '../../../../veri/atessu/yan/yan-magara-116.json';
import y_yan_magara_119 from '../../../../veri/atessu/yan/yan-magara-119.json';
import y_yan_magara_122 from '../../../../veri/atessu/yan/yan-magara-122.json';
import y_yan_magara_125 from '../../../../veri/atessu/yan/yan-magara-125.json';
import y_yan_magara_128 from '../../../../veri/atessu/yan/yan-magara-128.json';
import y_yan_magara_131 from '../../../../veri/atessu/yan/yan-magara-131.json';
import y_yan_magara_134 from '../../../../veri/atessu/yan/yan-magara-134.json';
import y_yan_magara_137 from '../../../../veri/atessu/yan/yan-magara-137.json';
import y_yan_magara_140 from '../../../../veri/atessu/yan/yan-magara-140.json';
import y_yan_orman_3 from '../../../../veri/atessu/yan/yan-orman-3.json';
import y_yan_orman_6 from '../../../../veri/atessu/yan/yan-orman-6.json';
import y_yan_orman_9 from '../../../../veri/atessu/yan/yan-orman-9.json';
import y_yan_orman_12 from '../../../../veri/atessu/yan/yan-orman-12.json';
import y_yan_orman_15 from '../../../../veri/atessu/yan/yan-orman-15.json';
import y_yan_orman_18 from '../../../../veri/atessu/yan/yan-orman-18.json';
import y_yan_orman_21 from '../../../../veri/atessu/yan/yan-orman-21.json';
import y_yan_orman_24 from '../../../../veri/atessu/yan/yan-orman-24.json';
import y_yan_orman_27 from '../../../../veri/atessu/yan/yan-orman-27.json';
import y_yan_orman_30 from '../../../../veri/atessu/yan/yan-orman-30.json';
import y_yan_orman_33 from '../../../../veri/atessu/yan/yan-orman-33.json';
import y_yan_orman_36 from '../../../../veri/atessu/yan/yan-orman-36.json';
import y_yan_orman_39 from '../../../../veri/atessu/yan/yan-orman-39.json';
import y_yan_orman_42 from '../../../../veri/atessu/yan/yan-orman-42.json';
import y_yan_orman_45 from '../../../../veri/atessu/yan/yan-orman-45.json';
import y_yan_orman_48 from '../../../../veri/atessu/yan/yan-orman-48.json';
import y_yan_orman_51 from '../../../../veri/atessu/yan/yan-orman-51.json';
import y_yan_orman_54 from '../../../../veri/atessu/yan/yan-orman-54.json';
import y_yan_orman_57 from '../../../../veri/atessu/yan/yan-orman-57.json';
import y_yan_orman_60 from '../../../../veri/atessu/yan/yan-orman-60.json';
import y_yan_orman_63 from '../../../../veri/atessu/yan/yan-orman-63.json';
import y_yan_orman_66 from '../../../../veri/atessu/yan/yan-orman-66.json';
import y_yan_orman_69 from '../../../../veri/atessu/yan/yan-orman-69.json';
import y_yan_orman_72 from '../../../../veri/atessu/yan/yan-orman-72.json';
import y_yan_orman_75 from '../../../../veri/atessu/yan/yan-orman-75.json';
import y_yan_orman_78 from '../../../../veri/atessu/yan/yan-orman-78.json';
import y_yan_orman_81 from '../../../../veri/atessu/yan/yan-orman-81.json';
import y_yan_orman_84 from '../../../../veri/atessu/yan/yan-orman-84.json';
import y_yan_orman_87 from '../../../../veri/atessu/yan/yan-orman-87.json';
import y_yan_orman_90 from '../../../../veri/atessu/yan/yan-orman-90.json';
import y_yan_orman_93 from '../../../../veri/atessu/yan/yan-orman-93.json';
import y_yan_orman_96 from '../../../../veri/atessu/yan/yan-orman-96.json';
import y_yan_orman_99 from '../../../../veri/atessu/yan/yan-orman-99.json';
import y_yan_orman_102 from '../../../../veri/atessu/yan/yan-orman-102.json';
import y_yan_orman_105 from '../../../../veri/atessu/yan/yan-orman-105.json';
import y_yan_orman_108 from '../../../../veri/atessu/yan/yan-orman-108.json';
import y_yan_orman_111 from '../../../../veri/atessu/yan/yan-orman-111.json';
import y_yan_orman_114 from '../../../../veri/atessu/yan/yan-orman-114.json';
import y_yan_orman_117 from '../../../../veri/atessu/yan/yan-orman-117.json';
import y_yan_orman_120 from '../../../../veri/atessu/yan/yan-orman-120.json';
import y_yan_orman_123 from '../../../../veri/atessu/yan/yan-orman-123.json';
import y_yan_orman_126 from '../../../../veri/atessu/yan/yan-orman-126.json';
import y_yan_orman_129 from '../../../../veri/atessu/yan/yan-orman-129.json';
import y_yan_orman_132 from '../../../../veri/atessu/yan/yan-orman-132.json';
import y_yan_orman_135 from '../../../../veri/atessu/yan/yan-orman-135.json';
import y_yan_orman_138 from '../../../../veri/atessu/yan/yan-orman-138.json';

/** Üreteçle üretilmiş, çözücüyle doğrulanmış yan bölümler (zorluk: 1–10) */
export const YAN_BOLUMLER: readonly (AtesSuBolum & { zorluk?: number })[] = ([
  y_yan_kuru_1,
  y_yan_kuru_4,
  y_yan_kuru_7,
  y_yan_kuru_10,
  y_yan_kuru_13,
  y_yan_kuru_16,
  y_yan_kuru_19,
  y_yan_kuru_22,
  y_yan_kuru_25,
  y_yan_kuru_28,
  y_yan_kuru_31,
  y_yan_kuru_34,
  y_yan_kuru_37,
  y_yan_kuru_40,
  y_yan_kuru_43,
  y_yan_kuru_46,
  y_yan_kuru_49,
  y_yan_kuru_52,
  y_yan_kuru_55,
  y_yan_kuru_58,
  y_yan_kuru_61,
  y_yan_kuru_64,
  y_yan_kuru_67,
  y_yan_kuru_70,
  y_yan_kuru_73,
  y_yan_kuru_76,
  y_yan_kuru_79,
  y_yan_kuru_82,
  y_yan_kuru_85,
  y_yan_kuru_88,
  y_yan_kuru_91,
  y_yan_kuru_94,
  y_yan_kuru_97,
  y_yan_kuru_100,
  y_yan_kuru_103,
  y_yan_kuru_106,
  y_yan_kuru_109,
  y_yan_kuru_112,
  y_yan_kuru_115,
  y_yan_kuru_118,
  y_yan_kuru_121,
  y_yan_kuru_124,
  y_yan_kuru_127,
  y_yan_kuru_130,
  y_yan_kuru_133,
  y_yan_kuru_136,
  y_yan_kuru_139,
  y_yan_magara_2,
  y_yan_magara_5,
  y_yan_magara_8,
  y_yan_magara_11,
  y_yan_magara_14,
  y_yan_magara_17,
  y_yan_magara_20,
  y_yan_magara_23,
  y_yan_magara_26,
  y_yan_magara_29,
  y_yan_magara_32,
  y_yan_magara_35,
  y_yan_magara_38,
  y_yan_magara_41,
  y_yan_magara_44,
  y_yan_magara_47,
  y_yan_magara_50,
  y_yan_magara_53,
  y_yan_magara_56,
  y_yan_magara_59,
  y_yan_magara_62,
  y_yan_magara_65,
  y_yan_magara_68,
  y_yan_magara_71,
  y_yan_magara_74,
  y_yan_magara_77,
  y_yan_magara_80,
  y_yan_magara_83,
  y_yan_magara_86,
  y_yan_magara_89,
  y_yan_magara_92,
  y_yan_magara_95,
  y_yan_magara_98,
  y_yan_magara_101,
  y_yan_magara_104,
  y_yan_magara_107,
  y_yan_magara_110,
  y_yan_magara_113,
  y_yan_magara_116,
  y_yan_magara_119,
  y_yan_magara_122,
  y_yan_magara_125,
  y_yan_magara_128,
  y_yan_magara_131,
  y_yan_magara_134,
  y_yan_magara_137,
  y_yan_magara_140,
  y_yan_orman_3,
  y_yan_orman_6,
  y_yan_orman_9,
  y_yan_orman_12,
  y_yan_orman_15,
  y_yan_orman_18,
  y_yan_orman_21,
  y_yan_orman_24,
  y_yan_orman_27,
  y_yan_orman_30,
  y_yan_orman_33,
  y_yan_orman_36,
  y_yan_orman_39,
  y_yan_orman_42,
  y_yan_orman_45,
  y_yan_orman_48,
  y_yan_orman_51,
  y_yan_orman_54,
  y_yan_orman_57,
  y_yan_orman_60,
  y_yan_orman_63,
  y_yan_orman_66,
  y_yan_orman_69,
  y_yan_orman_72,
  y_yan_orman_75,
  y_yan_orman_78,
  y_yan_orman_81,
  y_yan_orman_84,
  y_yan_orman_87,
  y_yan_orman_90,
  y_yan_orman_93,
  y_yan_orman_96,
  y_yan_orman_99,
  y_yan_orman_102,
  y_yan_orman_105,
  y_yan_orman_108,
  y_yan_orman_111,
  y_yan_orman_114,
  y_yan_orman_117,
  y_yan_orman_120,
  y_yan_orman_123,
  y_yan_orman_126,
  y_yan_orman_129,
  y_yan_orman_132,
  y_yan_orman_135,
  y_yan_orman_138,
] as unknown[]) as (AtesSuBolum & { zorluk?: number })[];
