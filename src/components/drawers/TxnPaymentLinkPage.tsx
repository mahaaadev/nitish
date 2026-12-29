import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import { XmLogoIcon } from '../Icons';

export interface TxnPaymentLinkPageProps {
  /** Selected XM crypto id: 'usdt' | 'btc' | 'eth' | 'usdc' | 'bnb' | 'xrp' | 'other' */
  initialCoinId: string;
  /** Deposit USD amount entered in XM */
  usdAmount: number;
  /** Live USD price per 1 coin (e.g. 1 for USDT/USDC, ~60800 for BTC) */
  liveUnitUsdPrice?: number;
  /** XM trading account ID (e.g. '450535804') */
  accountId: string;
  /** Called when user completes payment and clicks "Back to merchant" */
  onCompletePayment: (summary: {
    coinName: string;
    coinTicker: string;
    networkLabel: string;
    cryptoAmount: string;
  }) => void;
  /** Called when user navigates back / exits without paying */
  onCancelReturn: () => void;
}

type TxnLanguageCode =
  | 'en'
  | 'fr'
  | 'es'
  | 'pt'
  | 'tr'
  | 'ja'
  | 'zh'
  | 'ar'
  | 'vi'
  | 'ms'
  | 'ur'
  | 'hi';

interface TxnLanguageDef {
  code: TxnLanguageCode;
  label: string;
  rtl?: boolean;
}

const TXN_LANGUAGES: TxnLanguageDef[] = [
  { code: 'en', label: 'English' },
  { code: 'fr', label: 'Français' },
  { code: 'es', label: 'Español' },
  { code: 'pt', label: 'Português' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ja', label: '日本語' },
  { code: 'zh', label: '中文' },
  { code: 'ar', label: 'اللغة العربية', rtl: true },
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'ms', label: 'Bahasa Melayu' },
  { code: 'ur', label: 'اردو', rtl: true },
  { code: 'hi', label: 'हिन्दी' },
];

interface TxnStrings {
  totalAmount: string;
  selectCrypto: string;
  chooseCryptoSub: string;
  searchCrypto: string;
  backToCrypto: string;
  selectNetwork: string;
  chooseNetworkSub: string;
  continueToPayment: string;
  secureFooter: string;
  expiresIn: string;
  sendExactly: string;
  howDoesThisWork: string;
  toThisAddress: string;
  networkLabel: string;
  copy: string;
  copied: string;
  disclaimerPrefix: string;
  disclaimerMid: string;
  showQr: string;
  gotIt: string;
  howStep1Title: string;
  howStep1Desc: string;
  howStep2Title: string;
  howStep2Desc: string;
  howStep3Title: string;
  howStep3Desc: string;
}

const TXN_I18N: Record<TxnLanguageCode, TxnStrings> = {
  en: {
    totalAmount: 'Total Amount',
    selectCrypto: 'Select cryptocurrency',
    chooseCryptoSub: 'Choose the cryptocurrency you want to pay with',
    searchCrypto: 'Search cryptocurrency...',
    backToCrypto: 'Back to cryptocurrency',
    selectNetwork: 'Select network',
    chooseNetworkSub: 'Choose the network to use for this transaction',
    continueToPayment: 'Continue to payment',
    secureFooter: 'Secure payment • Encrypted connection',
    expiresIn: 'Payment request expires in',
    sendExactly: 'Send exactly',
    howDoesThisWork: 'How does this work?',
    toThisAddress: 'To this address',
    networkLabel: 'Network:',
    copy: 'Copy',
    copied: 'Copied',
    disclaimerPrefix: 'Only use the ',
    disclaimerMid:
      ' network listed below. Funds sent via an incorrect network will be permanently lost.',
    showQr: 'Show Address QR Code',
    gotIt: 'Got it',
    howStep1Title: 'Send payment from your wallet',
    howStep1Desc:
      'Copy the wallet address and the amount above and send from your crypto wallet',
    howStep2Title: 'We detect it automatically',
    howStep2Desc: 'Usually takes 30-60 seconds to detect on the blockchain',
    howStep3Title: "You'll see confirmation",
    howStep3Desc: 'This page will automatically update when payment is confirmed',
  },
  fr: {
    totalAmount: 'Montant total',
    selectCrypto: 'Sélectionner une cryptomonnaie',
    chooseCryptoSub: 'Choisissez la cryptomonnaie avec laquelle payer',
    searchCrypto: 'Rechercher...',
    backToCrypto: 'Retour aux cryptomonnaies',
    selectNetwork: 'Sélectionner le réseau',
    chooseNetworkSub: 'Choisissez le réseau à utiliser pour cette transaction',
    continueToPayment: 'Continuer vers le paiement',
    secureFooter: 'Paiement sécurisé • Connexion chiffrée',
    expiresIn: 'La demande de paiement expire dans',
    sendExactly: 'Envoyez exactement',
    howDoesThisWork: 'Comment ça marche ?',
    toThisAddress: 'À cette adresse',
    networkLabel: 'Réseau :',
    copy: 'Copier',
    copied: 'Copié',
    disclaimerPrefix: 'Utilisez uniquement le réseau ',
    disclaimerMid:
      ' indiqué ci-dessous. Les fonds envoyés via un mauvais réseau seront définitivement perdus.',
    showQr: "Afficher le code QR de l'adresse",
    gotIt: 'Compris',
    howStep1Title: 'Envoyez le paiement depuis votre portefeuille',
    howStep1Desc:
      "Copiez l'adresse du portefeuille et le montant ci-dessus et envoyez depuis votre portefeuille crypto",
    howStep2Title: 'Nous le détectons automatiquement',
    howStep2Desc: 'Prend généralement 30 à 60 secondes sur la blockchain',
    howStep3Title: 'Vous verrez la confirmation',
    howStep3Desc: 'Cette page se mettra automatiquement à jour dès confirmation',
  },
  es: {
    totalAmount: 'Importe total',
    selectCrypto: 'Seleccionar criptomoneda',
    chooseCryptoSub: 'Elija la criptomoneda con la que desea pagar',
    searchCrypto: 'Buscar criptomoneda...',
    backToCrypto: 'Volver a criptomonedas',
    selectNetwork: 'Seleccionar red',
    chooseNetworkSub: 'Elija la red que desea utilizar para esta transacción',
    continueToPayment: 'Continuar al pago',
    secureFooter: 'Pago seguro • Conexión cifrada',
    expiresIn: 'La solicitud de pago vence en',
    sendExactly: 'Envíe exactamente',
    howDoesThisWork: '¿Cómo funciona?',
    toThisAddress: 'A esta dirección',
    networkLabel: 'Red:',
    copy: 'Copiar',
    copied: 'Copiado',
    disclaimerPrefix: 'Utilice únicamente la red ',
    disclaimerMid:
      ' indicada a continuación. Los fondos enviados por una red incorrecta se perderán permanentemente.',
    showQr: 'Mostrar código QR de la dirección',
    gotIt: 'Entendido',
    howStep1Title: 'Envíe el pago desde su billetera',
    howStep1Desc:
      'Copie la dirección y el importe anteriores y envíelos desde su billetera cripto',
    howStep2Title: 'Lo detectamos automáticamente',
    howStep2Desc: 'Suele tardar entre 30 y 60 segundos en detectarse en la blockchain',
    howStep3Title: 'Verá la confirmación',
    howStep3Desc: 'Esta página se actualizará automáticamente al confirmarse el pago',
  },
  pt: {
    totalAmount: 'Valor total',
    selectCrypto: 'Selecionar criptomoeda',
    chooseCryptoSub: 'Escolha a criptomoeda para este pagamento',
    searchCrypto: 'Pesquisar criptomoeda...',
    backToCrypto: 'Voltar para criptomoedas',
    selectNetwork: 'Selecionar rede',
    chooseNetworkSub: 'Escolha a rede a ser usada nesta transação',
    continueToPayment: 'Continuar para o pagamento',
    secureFooter: 'Pagamento seguro • Conexão criptografada',
    expiresIn: 'A solicitação de pagamento expira em',
    sendExactly: 'Envie exatamente',
    howDoesThisWork: 'Como funciona?',
    toThisAddress: 'Para este endereço',
    networkLabel: 'Rede:',
    copy: 'Copiar',
    copied: 'Copiado',
    disclaimerPrefix: 'Use apenas a rede ',
    disclaimerMid:
      ' listada abaixo. Fundos enviados por uma rede incorreta serão perdidos permanentemente.',
    showQr: 'Mostrar código QR do endereço',
    gotIt: 'Entendi',
    howStep1Title: 'Envie o pagamento da sua carteira',
    howStep1Desc:
      'Copie o endereço da carteira e o valor acima e envie da sua carteira cripto',
    howStep2Title: 'Detectamos automaticamente',
    howStep2Desc: 'Geralmente leva de 30 a 60 segundos para detectar na blockchain',
    howStep3Title: 'Você verá a confirmação',
    howStep3Desc: 'Esta página será atualizada automaticamente quando confirmado',
  },
  tr: {
    totalAmount: 'Toplam Tutar',
    selectCrypto: 'Kripto para seçin',
    chooseCryptoSub: 'Ödeme yapmak istediğiniz kripto parayı seçin',
    searchCrypto: 'Kripto para ara...',
    backToCrypto: 'Kripto paralara dön',
    selectNetwork: 'Ağ seçin',
    chooseNetworkSub: 'Bu işlem için kullanılacak ağı seçin',
    continueToPayment: 'Ödemeye devam et',
    secureFooter: 'Güvenli ödeme • Şifreli bağlantı',
    expiresIn: 'Ödeme talebinin sona ermesine kalan süre',
    sendExactly: 'Tam olarak gönderin',
    howDoesThisWork: 'Nasıl çalışır?',
    toThisAddress: 'Bu adrese',
    networkLabel: 'Ağ:',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    disclaimerPrefix: 'Yalnızca aşağıda belirtilen ',
    disclaimerMid:
      ' ağını kullanın. Yanlış ağ üzerinden gönderilen fonlar kalıcı olarak kaybolacaktır.',
    showQr: 'Adres QR Kodunu Göster',
    gotIt: 'Anladım',
    howStep1Title: 'Cüzdanınızdan ödeme gönderin',
    howStep1Desc: 'Yukarıdaki cüzdan adresini ve tutarı kopyalayıp kripto cüzdanınızdan gönderin',
    howStep2Title: 'Otomatik olarak algılarız',
    howStep2Desc: 'Blokzincirinde algılanması genellikle 30-60 saniye sürer',
    howStep3Title: 'Onayı göreceksiniz',
    howStep3Desc: 'Ödeme onaylandığında bu sayfa otomatik olarak güncellenecektir',
  },
  ja: {
    totalAmount: '合計金額',
    selectCrypto: '暗号資産を選択',
    chooseCryptoSub: 'お支払いに使用する暗号資産を選択してください',
    searchCrypto: '暗号資産を検索...',
    backToCrypto: '暗号資産の選択に戻る',
    selectNetwork: 'ネットワークを選択',
    chooseNetworkSub: 'この取引に使用するネットワークを選択してください',
    continueToPayment: 'お支払いへ進む',
    secureFooter: '安全な決済 • 暗号化された接続',
    expiresIn: 'お支払いリクエストの有効期限',
    sendExactly: '正確な金額を送金',
    howDoesThisWork: 'ご利用方法',
    toThisAddress: '送金先アドレス',
    networkLabel: 'ネットワーク:',
    copy: 'コピー',
    copied: 'コピー済み',
    disclaimerPrefix: '必ず下記の ',
    disclaimerMid:
      ' ネットワークのみをご使用ください。異なるネットワークで送金された資金は永久に失われます。',
    showQr: 'アドレスのQRコードを表示',
    gotIt: '了解しました',
    howStep1Title: 'ウォレットから送金',
    howStep1Desc: '上記のウォレットアドレスと金額をコピーし、暗号資産ウォレットから送金してください',
    howStep2Title: '自動的に検知します',
    howStep2Desc: '通常30〜60秒でブロックチェーン上の取引を検知します',
    howStep3Title: '確認完了の表示',
    howStep3Desc: '支払いが確認されるとこのページは自動的に更新されます',
  },
  zh: {
    totalAmount: '总金额',
    selectCrypto: '选择加密货币',
    chooseCryptoSub: '选择您要用于支付的加密货币',
    searchCrypto: '搜索加密货币...',
    backToCrypto: '返回选择加密货币',
    selectNetwork: '选择网络',
    chooseNetworkSub: '选择用于此交易的区块链网络',
    continueToPayment: '继续支付',
    secureFooter: '安全支付 • 加密连接',
    expiresIn: '付款请求将在以下时间后过期',
    sendExactly: '请准确发送',
    howDoesThisWork: '如何操作？',
    toThisAddress: '至此地址',
    networkLabel: '网络:',
    copy: '复制',
    copied: '已复制',
    disclaimerPrefix: '请仅使用下方列出的 ',
    disclaimerMid: ' 网络。通过错误网络发送的资金将永久丢失。',
    showQr: '显示地址二维码',
    gotIt: '知道了',
    howStep1Title: '从您的钱包发送付款',
    howStep1Desc: '复制上方的钱包地址和金额，并从您的加密钱包发送',
    howStep2Title: '我们会自动检测',
    howStep2Desc: '通常需要 30-60 秒在区块链上检测到交易',
    howStep3Title: '您将看到确认信息',
    howStep3Desc: '付款确认后，此页面将自动更新',
  },
  ar: {
    totalAmount: 'المبلغ الإجمالي',
    selectCrypto: 'اختر العملة الرقمية',
    chooseCryptoSub: 'اختر العملة الرقمية التي تريد الدفع بها',
    searchCrypto: 'ابحث عن عملة رقمية...',
    backToCrypto: 'العودة إلى العملات الرقمية',
    selectNetwork: 'اختر الشبكة',
    chooseNetworkSub: 'اختر الشبكة المستخدمة لهذه المعاملة',
    continueToPayment: 'المتابعة إلى الدفع',
    secureFooter: 'دفع آمن • اتصال مشفر',
    expiresIn: 'تنتهي صلاحية طلب الدفع خلال',
    sendExactly: 'أرسل بالضبط',
    howDoesThisWork: 'كيف يعمل هذا؟',
    toThisAddress: 'إلى هذا العنوان',
    networkLabel: 'الشبكة:',
    copy: 'نسخ',
    copied: 'تم النسخ',
    disclaimerPrefix: 'استخدم فقط شبكة ',
    disclaimerMid: ' الموضحة أدناه. الأموال المرسلة عبر شبكة خاطئة ستُفقد نهائياً.',
    showQr: 'إظهار رمز QR للعنوان',
    gotIt: 'حسناً',
    howStep1Title: 'أرسل الدفعة من محفظتك',
    howStep1Desc: 'انسخ عنوان المحفظة والمبلغ أعلاه وأرسل من محفظتك الرقمية',
    howStep2Title: 'نكتشفها تلقائياً',
    howStep2Desc: 'يستغرق الأمر عادةً من 30 إلى 60 ثانية للاكتشاف على البلوكشين',
    howStep3Title: 'سترى التأكيد',
    howStep3Desc: 'سيتم تحديث هذه الصفحة تلقائياً عند تأكيد الدفع',
  },
  vi: {
    totalAmount: 'Tổng số tiền',
    selectCrypto: 'Chọn tiền điện tử',
    chooseCryptoSub: 'Chọn loại tiền điện tử bạn muốn thanh toán',
    searchCrypto: 'Tìm kiếm tiền điện tử...',
    backToCrypto: 'Quay lại chọn tiền điện tử',
    selectNetwork: 'Chọn mạng lưới',
    chooseNetworkSub: 'Chọn mạng lưới sử dụng cho giao dịch này',
    continueToPayment: 'Tiếp tục thanh toán',
    secureFooter: 'Thanh toán an toàn • Kết nối mã hóa',
    expiresIn: 'Yêu cầu thanh toán hết hạn sau',
    sendExactly: 'Gửi chính xác',
    howDoesThisWork: 'Cách thức hoạt động?',
    toThisAddress: 'Đến địa chỉ này',
    networkLabel: 'Mạng:',
    copy: 'Sao chép',
    copied: 'Đã chép',
    disclaimerPrefix: 'Chỉ sử dụng mạng ',
    disclaimerMid: ' bên dưới. Tiền gửi qua sai mạng lưới sẽ bị mất vĩnh viễn.',
    showQr: 'Hiện Mã QR Địa Chỉ',
    gotIt: 'Đã hiểu',
    howStep1Title: 'Gửi thanh toán từ ví của bạn',
    howStep1Desc: 'Sao chép địa chỉ ví và số tiền ở trên rồi gửi từ ví tiền điện tử của bạn',
    howStep2Title: 'Tự động phát hiện giao dịch',
    howStep2Desc: 'Thường mất 30-60 giây để phát hiện trên blockchain',
    howStep3Title: 'Xem xác nhận hoàn tất',
    howStep3Desc: 'Trang này sẽ tự động cập nhật khi thanh toán được xác nhận',
  },
  ms: {
    totalAmount: 'Jumlah Keseluruhan',
    selectCrypto: 'Pilih mata wang kripto',
    chooseCryptoSub: 'Pilih mata wang kripto untuk pembayaran ini',
    searchCrypto: 'Cari mata wang kripto...',
    backToCrypto: 'Kembali ke mata wang kripto',
    selectNetwork: 'Pilih rangkaian',
    chooseNetworkSub: 'Pilih rangkaian untuk digunakan bagi transaksi ini',
    continueToPayment: 'Teruskan ke pembayaran',
    secureFooter: 'Pembayaran selamat • Sambungan disulitkan',
    expiresIn: 'Permintaan pembayaran tamat dalam',
    sendExactly: 'Hantar tepat',
    howDoesThisWork: 'Bagaimana ia berfungsi?',
    toThisAddress: 'Ke alamat ini',
    networkLabel: 'Rangkaian:',
    copy: 'Salin',
    copied: 'Disalin',
    disclaimerPrefix: 'Hanya gunakan rangkaian ',
    disclaimerMid:
      ' yang disenaraikan di bawah. Dana yang dihantar melalui rangkaian yang salah akan hilang secara kekal.',
    showQr: 'Tunjukkan Kod QR Alamat',
    gotIt: 'Faham',
    howStep1Title: 'Hantar bayaran dari dompet anda',
    howStep1Desc: 'Salin alamat dompet dan jumlah di atas serta hantar dari dompet kripto anda',
    howStep2Title: 'Kami mengesannya secara automatik',
    howStep2Desc: 'Biasanya mengambil masa 30-60 saat untuk dikesan pada blokrantaian',
    howStep3Title: 'Anda akan melihat pengesahan',
    howStep3Desc: 'Halaman ini akan dikemas kini secara automatik apabila bayaran disahkan',
  },
  ur: {
    totalAmount: 'کل رقم',
    selectCrypto: 'کرپٹو کرنسی منتخب کریں',
    chooseCryptoSub: 'ادائیگی کے لیے کرپٹو کرنسی منتخب کریں',
    searchCrypto: 'تلاش کریں...',
    backToCrypto: 'واپس کرپٹو کرنسی پر',
    selectNetwork: 'نیٹ ورک منتخب کریں',
    chooseNetworkSub: 'اس لین دین کے لیے استعمال ہونے والا نیٹ ورک منتخب کریں',
    continueToPayment: 'ادائیگی جاری رکھیں',
    secureFooter: 'محفوظ ادائیگی • انکرپٹڈ کنکشن',
    expiresIn: 'ادائیگی کی درخواست ختم ہونے کا وقت',
    sendExactly: 'بالکل اتنی رقم بھیجیں',
    howDoesThisWork: 'یہ کیسے کام کرتا ہے؟',
    toThisAddress: 'اس ایڈریس پر',
    networkLabel: 'نیٹ ورک:',
    copy: 'کاپی',
    copied: 'کاپی ہو گیا',
    disclaimerPrefix: 'صرف نیچے درج ',
    disclaimerMid:
      ' نیٹ ورک استعمال کریں۔ غلط نیٹ ورک پر بھیجی گئی رقم مستقل طور پر ضائع ہو جائے گی۔',
    showQr: 'ایڈریس QR کوڈ دکھائیں',
    gotIt: 'سمجھ گیا',
    howStep1Title: 'اپنے والیٹ سے ادائیگی بھیجیں',
    howStep1Desc: 'اوپر دیا گیا والیٹ ایڈریس اور رقم کاپی کریں اور اپنے کرپٹو والیٹ سے بھیجیں',
    howStep2Title: 'ہم خودکار طور پر پتہ لگاتے ہیں',
    howStep2Desc: 'بلاک چین پر پتہ لگانے میں عموماً 30 سے 60 سیکنڈ لگتے ہیں',
    howStep3Title: 'آپ کو تصدیق نظر آئے گی',
    howStep3Desc: 'ادائیگی کی تصدیق ہونے پر یہ صفحہ خودکار طور پر اپ ڈیٹ ہو جائے گا',
  },
  hi: {
    totalAmount: 'कुल राशि',
    selectCrypto: 'क्रिप्टोकरेंसी चुनें',
    chooseCryptoSub: 'भुगतान के लिए क्रिप्टोकरेंसी चुनें',
    searchCrypto: 'क्रिप्टोकरेंसी खोजें...',
    backToCrypto: 'क्रिप्टोकरेंसी पर वापस जाएं',
    selectNetwork: 'नेटवर्क चुनें',
    chooseNetworkSub: 'इस लेनदेन के लिए उपयोग करने हेतु नेटवर्क चुनें',
    continueToPayment: 'भुगतान के लिए आगे बढ़ें',
    secureFooter: 'सुरक्षित भुगतान • एन्क्रिप्टेड कनेक्शन',
    expiresIn: 'भुगतान अनुरोध समाप्त होने का समय',
    sendExactly: 'ठीक इतनी राशि भेजें',
    howDoesThisWork: 'यह कैसे काम करता है?',
    toThisAddress: 'इस पते पर',
    networkLabel: 'नेटवर्क:',
    copy: 'कॉपी',
    copied: 'कॉपी हो गया',
    disclaimerPrefix: 'केवल नीचे सूचीबद्ध ',
    disclaimerMid:
      ' नेटवर्क का ही उपयोग करें। गलत नेटवर्क के माध्यम से भेजी गई धनराशि स्थायी रूप से खो जाएगी।',
    showQr: 'पते का QR कोड दिखाएं',
    gotIt: 'समझ गया',
    howStep1Title: 'अपने वॉलेट से भुगतान भेजें',
    howStep1Desc: 'ऊपर दिए गए वॉलेट पते और राशि को कॉपी करें और अपने क्रिप्टो वॉलेट से भेजें',
    howStep2Title: 'हम इसे स्वतः पहचान लेते हैं',
    howStep2Desc: 'ब्लॉकचेन पर पहचानने में आमतौर पर 30-60 सेकंड लगते हैं',
    howStep3Title: 'आपको पुष्टि दिखाई देगी',
    howStep3Desc: 'भुगतान की पुष्टि होते ही यह पेज स्वतः अपडेट हो जाएगा',
  },
};

/* ==========================================================================
   Circular Language Flag SVGs (verbatim flag-icons 1x1 gb.svg for English)
   ========================================================================== */

const CircularLanguageFlag: React.FC<{ code: TxnLanguageCode; size?: number }> = ({
  code,
  size = 32,
}) => {
  const uid = useId();
  const clipId = `${uid}-flag-clip`;
  if (code === 'en') {
    // Verbatim flag-icons-gb (1x1 viewBox="0 0 512 512") used on app.txn.io
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 512 512"
        className="rounded-full block shrink-0 overflow-hidden"
      >
        <defs>
          <clipPath id={clipId}>
            <circle cx="256" cy="256" r="256" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${clipId})`}>
          <path fill="#012169" d="M0 0h512v512H0z" />
          <path
            fill="#FFF"
            d="M512 0v64L322 256l190 187v69h-67L254 324 68 512H0v-68l186-187L0 74V0h62l192 188L440 0z"
          />
          <path
            fill="#C8102E"
            d="m184 324 11 34L42 512H0v-3l184-185zm124-12 54 8 150 147v45L308 312zM512 0 320 196l-4-44L466 0h46zM0 1l193 189-59-8L0 49V1z"
          />
          <path fill="#FFF" d="M176 0v512h160V0H176zM0 176v160h512V176H0z" />
          <path fill="#C8102E" d="M0 208v96h512v-96H0zM208 0v512h96V0h-96z" />
        </g>
      </svg>
    );
  }
  if (code === 'fr') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="10.7" height="32" fill="#002395" />
        <rect x="10.7" width="10.6" height="32" fill="#FFFFFF" />
        <rect x="21.3" width="10.7" height="32" fill="#ED2939" />
      </svg>
    );
  }
  if (code === 'es') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="8" fill="#AA151B" />
        <rect y="8" width="32" height="16" fill="#F1BF00" />
        <rect y="24" width="32" height="8" fill="#AA151B" />
      </svg>
    );
  }
  if (code === 'pt') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="13" height="32" fill="#006600" />
        <rect x="13" width="19" height="32" fill="#FF0000" />
        <circle cx="13" cy="16" r="4.5" fill="#FFCC00" />
      </svg>
    );
  }
  if (code === 'tr') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="32" fill="#E30A17" />
        <circle cx="14" cy="16" r="6.5" fill="#FFFFFF" />
        <circle cx="15.7" cy="16" r="5.1" fill="#E30A17" />
        <polygon points="20.5,16 24,14.3 22.8,17.7 21.5,14.5 24,17.2" fill="#FFFFFF" />
      </svg>
    );
  }
  if (code === 'ja') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        className="rounded-full block shrink-0 border border-[#e5e7eb]"
      >
        <rect width="32" height="32" fill="#FFFFFF" />
        <circle cx="16" cy="16" r="7.5" fill="#BC002D" />
      </svg>
    );
  }
  if (code === 'zh') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="32" fill="#DE2910" />
        <circle cx="10.5" cy="11" r="3.5" fill="#FFDE00" />
        <circle cx="16.5" cy="6.8" r="1.1" fill="#FFDE00" />
        <circle cx="18.7" cy="9.8" r="1.1" fill="#FFDE00" />
        <circle cx="18.5" cy="13.5" r="1.1" fill="#FFDE00" />
        <circle cx="16.2" cy="16.2" r="1.1" fill="#FFDE00" />
      </svg>
    );
  }
  if (code === 'ar') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="32" fill="#006C35" />
        <rect x="7" y="13" width="18" height="3" rx="1.5" fill="#FFFFFF" />
        <rect x="9" y="18.5" width="14" height="1.8" rx="0.9" fill="#FFFFFF" />
      </svg>
    );
  }
  if (code === 'vi') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="32" fill="#DA251D" />
        <polygon
          points="16,8.5 18,14 23.8,14 19.1,17.4 20.9,23 16,19.6 11.1,23 12.9,17.4 8.2,14 14,14"
          fill="#FFFF00"
        />
      </svg>
    );
  }
  if (code === 'ms') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="32" height="32" fill="#FFFFFF" />
        <rect y="0" width="32" height="4.5" fill="#CC0001" />
        <rect y="9" width="32" height="4.5" fill="#CC0001" />
        <rect y="18" width="32" height="4.5" fill="#CC0001" />
        <rect y="27" width="32" height="5" fill="#CC0001" />
        <rect width="17" height="17" fill="#010066" />
        <circle cx="8.5" cy="8.5" r="4" fill="#FFCC00" />
      </svg>
    );
  }
  if (code === 'ur') {
    return (
      <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
        <rect width="8" height="32" fill="#FFFFFF" />
        <rect x="8" width="24" height="32" fill="#01411C" />
        <circle cx="19.5" cy="16" r="6" fill="#FFFFFF" />
        <circle cx="21.2" cy="14.8" r="5" fill="#01411C" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className="rounded-full block shrink-0">
      <rect width="32" height="10.7" fill="#FF9933" />
      <rect y="10.7" width="32" height="10.6" fill="#FFFFFF" />
      <rect y="21.3" width="32" height="10.7" fill="#138808" />
      <circle cx="16" cy="16" r="3.4" fill="none" stroke="#000080" strokeWidth="1.4" />
    </svg>
  );
};

/* ==========================================================================
   Verbatim 32x32 (rendered at 40x40) app.txn.io Currency & Network SVGs
   ========================================================================== */

type TxnIconKey =
  | 'usdt'
  | 'usdc'
  | 'btc'
  | 'eth'
  | 'bnb'
  | 'xrp'
  | 'ltc'
  | 'tron'
  | 'bsc'
  | 'polygon'
  | 'solana';

const TxnCoinOrNetworkIcon: React.FC<{ icon: TxnIconKey; size?: number }> = ({
  icon,
  size = 40,
}) => {
  switch (icon) {
    case 'usdt':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#009393" />
          <path
            fillRule="evenodd"
            clipRule="evenodd"
            d="M16.0003 17.6922C20.3103 17.6922 23.9123 16.9628 24.7926 15.9881C24.0451 15.1614 21.3416 14.5104 17.9081 14.3323V16.3914C17.2935 16.4234 16.6544 16.439 15.9997 16.439C15.3449 16.439 14.7059 16.4234 14.09 16.3914V14.3323C10.6578 14.5104 7.95297 15.1614 7.20551 15.9881C8.08705 16.9628 11.6903 17.6922 16.0003 17.6922ZM23.6579 8V10.8356H17.9081V12.8019C21.9468 13.012 24.9774 13.8763 25 14.9105V17.0669C24.9774 18.1011 21.9468 18.9635 17.9081 19.1743V24H14.0906V19.1743C10.0519 18.9642 7.02256 18.1011 7 17.0669V14.9105C7.02256 13.8763 10.0519 13.012 14.0906 12.8019V10.8356H8.3408V8H23.6579Z"
            fill="white"
          />
        </svg>
      );
    case 'tron':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#FF0040" />
          <path
            d="M22.4906 10.3013L8.19995 7.7998L15.7206 25.7998L26.2 13.656L22.4906 10.3013ZM22.2609 11.4032L24.4473 13.3801L18.4684 14.4095L22.2609 11.4032ZM17.1693 14.2032L10.8676 9.23231L21.1677 11.0349L17.1693 14.2032ZM16.7207 15.0829L15.6929 23.1637L10.1526 9.90006L16.7207 15.0829ZM17.6713 15.5114L24.2928 14.3718L16.6979 23.1712L17.6713 15.5114Z"
            fill="white"
          />
        </svg>
      );
    case 'bsc':
    case 'bnb':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#FFBB00" />
          <path
            d="M12.5044 14.5636L16 11.068L19.4974 14.5654L21.5314 12.5314L16 7L10.4704 12.5296L12.5044 14.5636ZM7 16L9.034 13.966L11.068 16L9.034 18.034L7 16ZM12.5044 17.4364L16 20.932L19.4974 17.4346L21.5314 19.4677L16 25L10.4704 19.4704L10.4677 19.4677L12.5044 17.4364ZM20.932 16L22.966 13.966L25 16L22.966 18.034L20.932 16ZM18.0628 15.9982H18.0646V16L16 18.0646L13.9381 16.0036L13.9345 16L13.9381 15.9973L14.299 15.6355L14.4745 15.46L16 13.9354L18.0637 15.9991L18.0628 15.9982Z"
            fill="white"
          />
        </svg>
      );
    case 'eth':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#6666FF" />
          <path d="M16.0017 5L22.6 16.204L16.0017 13.1326V5Z" fill="white" />
          <path d="M16.0017 27V21.4732L22.6 17.4839L16.0017 27Z" fill="white" />
          <path
            opacity="0.2"
            d="M16.0017 20.1955L9.40432 16.2044L16.0017 13.1348V20.1955Z"
            fill="white"
          />
          <g opacity="0.6">
            <path d="M16.0017 5V13.1326L9.4043 16.204L16.0017 5Z" fill="white" />
            <path d="M16.0017 21.4741V27L9.3999 17.4839L16.0017 21.4741Z" fill="white" />
            <path d="M22.6 16.204L16.0017 20.1951V13.1344L22.6 16.204Z" fill="white" />
          </g>
        </svg>
      );
    case 'polygon':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#6600FF" />
          <path
            d="M13.7513 14.0762L12.0634 13.0959L7 16.0369V21.8988L12.0634 24.8297L17.1269 21.8988V12.7826L19.9366 11.1554L22.7462 12.7826V16.0369L19.9366 17.6641L18.2487 16.6837V19.2913L19.9366 20.2716L25 17.3407V11.4788L19.9366 8.54785L14.8731 11.4788V20.595L12.0634 22.2222L9.25379 20.595V17.3306L12.0634 15.7034L13.7513 16.6837V14.0762Z"
            fill="white"
          />
        </svg>
      );
    case 'solana':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#66CCAA" />
          <path
            d="M9.92443 19.7136C10.033 19.605 10.1824 19.5416 10.3408 19.5416H24.7049C24.9674 19.5416 25.0986 19.8584 24.9131 20.044L22.0756 22.8815C21.967 22.9901 21.8176 23.0535 21.6592 23.0535H7.29507C7.03259 23.0535 6.90135 22.7367 7.0869 22.5511L9.92443 19.7136Z"
            fill="white"
          />
          <path
            d="M9.92443 9.11924C10.0376 9.01062 10.1869 8.94727 10.3408 8.94727H24.7049C24.9674 8.94727 25.0986 9.26406 24.9131 9.4496L22.0756 12.2871C21.967 12.3957 21.8176 12.4591 21.6592 12.4591H7.29507C7.03259 12.4591 6.90135 12.1423 7.0869 11.9568L9.92443 9.11924Z"
            fill="white"
          />
          <path
            d="M22.0756 14.3825C21.967 14.2739 21.8176 14.2105 21.6592 14.2105H7.29507C7.03259 14.2105 6.90135 14.5273 7.0869 14.7128L9.92443 17.5504C10.033 17.659 10.1824 17.7223 10.3408 17.7223H24.7049C24.9674 17.7223 25.0986 17.4056 24.9131 17.22L22.0756 14.3825Z"
            fill="white"
          />
        </svg>
      );
    case 'usdc':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#2775CA" />
          <path
            d="M12.6 9.3C9.6 10.7 8.1 14.2 9.2 17.5C9.8 19.3 11.1 20.7 12.6 21.5V19.6C11.1 18.6 10.4 16.7 10.9 14.8C11.2 13.4 12.2 12.2 12.6 11.9V9.3ZM19.4 9.3V11.9C20.8 12.8 21.6 14.7 21.1 16.6C20.8 18 19.8 19.2 19.4 19.6V21.5C22.4 20.1 23.9 16.6 22.8 13.3C22.2 11.5 20.9 10.1 19.4 9.3ZM15.2 9.8V11.3C13.7 11.5 12.8 12.5 12.8 13.8C12.8 15.2 13.8 15.9 15.5 16.3C16.9 16.6 17.4 17 17.4 17.7C17.4 18.5 16.7 19 15.7 19C14.6 19 13.9 18.5 13.7 17.7H12.1C12.3 19.2 13.5 20.2 15.2 20.4V21.9H16.6V20.4C18.2 20.1 19.1 19.1 19.1 17.7C19.1 16.2 18.1 15.5 16.3 15.1C15 14.8 14.5 14.4 14.5 13.7C14.5 13 15.1 12.6 16 12.6C16.9 12.6 17.5 13 17.7 13.7H19.2C19 12.3 18 11.5 16.6 11.3V9.8H15.2Z"
            fill="white"
          />
        </svg>
      );
    case 'btc':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#F7931A" />
          <path
            d="M21.8 14.1C22.1 12.2 20.6 11.2 18.6 10.5L19.3 7.9L17.7 7.5L17.1 10C16.7 9.9 16.2 9.8 15.8 9.7L16.4 7.2L14.8 6.8L14.2 9.4C13.8 9.3 13.5 9.2 13.2 9.1L11 8.6L10.6 10.3C10.6 10.3 11.8 10.6 11.7 10.6C12.4 10.8 12.5 11.2 12.5 11.6L11.7 14.7C11.8 14.7 11.9 14.8 12 14.8L11.7 14.7L10.6 19C10.5 19.3 10.2 19.6 9.7 19.5C9.7 19.5 8.6 19.2 8.6 19.2L7.8 21L9.9 21.5C10.3 21.6 10.7 21.7 11.1 21.8L10.4 24.4L12 24.8L12.6 22.2C13.1 22.3 13.5 22.4 13.9 22.5L13.3 25.1L14.9 25.5L15.6 22.9C18.3 23.4 20.3 23.2 21.2 20.8C21.9 18.8 21.1 17.7 19.7 17C20.8 16.7 21.6 15.9 21.8 14.1ZM18.1 19.3C17.6 21.3 14.3 20.2 13.2 19.9L14.1 16.4C15.2 16.7 18.6 17.2 18.1 19.3ZM18.6 14C18.1 15.8 15.4 14.9 14.5 14.7L15.3 11.5C16.2 11.7 19.1 12.1 18.6 14Z"
            fill="white"
          />
        </svg>
      );
    case 'xrp':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#23292F" />
          <path
            d="M22.2 9H24.6L19.5 14C17.6 15.9 14.4 15.9 12.5 14L7.4 9H9.8L13.7 12.8C15 14.1 17 14.1 18.3 12.8L22.2 9ZM9.8 23H7.4L12.5 18C14.4 16.1 17.6 16.1 19.5 18L24.6 23H22.2L18.3 19.2C17 17.9 15 17.9 13.7 19.2L9.8 23Z"
            fill="white"
          />
        </svg>
      );
    case 'ltc':
      return (
        <svg width={size} height={size} viewBox="0 0 32 32" fill="none" className="block shrink-0">
          <circle cx="16" cy="16" r="16" fill="#345D9D" />
          <path
            d="M12.9 18.4L11.5 18.9L12 16.9L13.4 16.4L15.1 9.5H18.7L17.3 15L19.1 14.3L18.6 16.3L16.8 17L16 20.1H22L21.3 23H11.7L12.9 18.4Z"
            fill="white"
          />
        </svg>
      );
  }
};

/* ==========================================================================
   Supported txn.io Currencies & Networks Catalog
   ========================================================================== */

interface TxnNetworkOption {
  id: string;
  label: string;
  icon: TxnIconKey;
  address: string;
  tagRequired?: boolean;
  destinationTag?: string;
}

interface TxnCoinDef {
  id: string;
  displayName: string;
  ticker: string;
  icon: TxnIconKey;
  defaultUsdPrice: number;
  networks: TxnNetworkOption[];
}

const TXN_COINS: TxnCoinDef[] = [
  {
    id: 'usdt',
    displayName: 'Tether USD',
    ticker: 'USDT',
    icon: 'usdt',
    defaultUsdPrice: 1,
    networks: [
      {
        id: 'tron',
        label: 'Tron',
        icon: 'tron',
        address: 'TQrFTdFNfwv45HZ7h28GMbAKFVzauCNExf',
      },
      {
        id: 'bsc',
        label: 'Binance Smart Chain',
        icon: 'bsc',
        address: '0x71C94E2b8F3dA09c14E7b6D20A85fE39C4b182A1',
      },
      {
        id: 'ethereum',
        label: 'Ethereum',
        icon: 'eth',
        address: '0x82A1F04c9B37e2D61A5c8E904b72D31C9e405FA8',
      },
      {
        id: 'polygon',
        label: 'Polygon',
        icon: 'polygon',
        address: '0x49E3c81D7A20f5B93e6C12a87F40d9E21B63c7D4',
      },
      {
        id: 'solana',
        label: 'Solana',
        icon: 'solana',
        address: '7xKm9Qp3Lw8Vn2Jc5Rb4Yt6Hm8Za3Kd9Wp2Nf5Qx7Sol',
      },
    ],
  },
  {
    id: 'usdc',
    displayName: 'USD Coin',
    ticker: 'USDC',
    icon: 'usdc',
    defaultUsdPrice: 1,
    networks: [
      {
        id: 'ethereum',
        label: 'Ethereum',
        icon: 'eth',
        address: '0x54C9a28F7e10D3b69C41e8A20B75fD19E3c841B6',
      },
      {
        id: 'polygon',
        label: 'Polygon',
        icon: 'polygon',
        address: '0x49E3c81D7A20f5B93e6C12a87F40d9E21B63c7D4',
      },
      {
        id: 'solana',
        label: 'Solana',
        icon: 'solana',
        address: '7xKm9Qp3Lw8Vn2Jc5Rb4Yt6Hm8Za3Kd9Wp2Nf5Qx7Sol',
      },
      {
        id: 'bsc',
        label: 'Binance Smart Chain',
        icon: 'bsc',
        address: '0x71C94E2b8F3dA09c14E7b6D20A85fE39C4b182A1',
      },
    ],
  },
  {
    id: 'btc',
    displayName: 'Bitcoin',
    ticker: 'BTC',
    icon: 'btc',
    defaultUsdPrice: 60800,
    networks: [
      {
        id: 'bitcoin',
        label: 'Bitcoin',
        icon: 'btc',
        address: 'bc1qxm82k7vqp4l8nr3wj6cvb2n5mk9xh4pq29s4f7',
      },
    ],
  },
  {
    id: 'eth',
    displayName: 'Ethereum',
    ticker: 'ETH',
    icon: 'eth',
    defaultUsdPrice: 2150,
    networks: [
      {
        id: 'ethereum',
        label: 'Ethereum',
        icon: 'eth',
        address: '0x94E2c71B8a30F5d92E41c8A60B73fD28E1c950A4',
      },
    ],
  },
  {
    id: 'bnb',
    displayName: 'BNB',
    ticker: 'BNB',
    icon: 'bnb',
    defaultUsdPrice: 625,
    networks: [
      {
        id: 'bsc',
        label: 'Binance Smart Chain',
        icon: 'bsc',
        address: '0x71B49E2c8F3dA09c14E7b6D20A85fE39C4b1B9A2',
      },
    ],
  },
  {
    id: 'xrp',
    displayName: 'Ripple',
    ticker: 'XRP',
    icon: 'xrp',
    defaultUsdPrice: 2.2,
    networks: [
      {
        id: 'xrpl',
        label: 'XRP Ledger',
        icon: 'xrp',
        address: 'rXm92K7vQp4L8nR3wJ6cVb2N5mK9xH4pQ2',
        tagRequired: true,
        destinationTag: '450535804',
      },
    ],
  },
  {
    id: 'ltc',
    displayName: 'Litecoin',
    ticker: 'LTC',
    icon: 'ltc',
    defaultUsdPrice: 88,
    networks: [
      {
        id: 'litecoin',
        label: 'Litecoin',
        icon: 'ltc',
        address: 'ltc1qxm82k7vqp4l8nr3wj6cvb2n5mk9xh4pq2ltc93',
      },
    ],
  },
  {
    id: 'trx',
    displayName: 'Tron',
    ticker: 'TRX',
    icon: 'tron',
    defaultUsdPrice: 0.24,
    networks: [
      {
        id: 'tron',
        label: 'Tron',
        icon: 'tron',
        address: 'TQrFTdFNfwv45HZ7h28GMbAKFVzauCNExf',
      },
    ],
  },
  {
    id: 'sol',
    displayName: 'Solana',
    ticker: 'SOL',
    icon: 'solana',
    defaultUsdPrice: 148,
    networks: [
      {
        id: 'solana',
        label: 'Solana',
        icon: 'solana',
        address: '7xKm9Qp3Lw8Vn2Jc5Rb4Yt6Hm8Za3Kd9Wp2Nf5Qx7Sol',
      },
    ],
  },
];

/* ==========================================================================
   Verbatim Copy SVG (16x16 Lucide copy icon from live app.txn.io)
   ========================================================================== */

const TxnCopyIcon16: React.FC = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="w-[16px] h-[16px] block shrink-0"
  >
    <rect width="14" height="14" x="8" y="8" rx="2" ry="2" />
    <path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2" />
  </svg>
);

/* ==========================================================================
   Exact qr-code-styling 184x184 #112244 Rounded SVG QR Code (live app.txn.io)
   ========================================================================== */

const TxnStyledQrCode: React.FC<{ data: string }> = ({ data }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.innerHTML = '';
    const qr = new QRCodeStyling({
      width: 184,
      height: 184,
      type: 'svg',
      data,
      margin: 0,
      qrOptions: {
        errorCorrectionLevel: 'M',
      },
      dotsOptions: {
        color: '#112244',
        type: 'rounded',
      },
      cornersSquareOptions: {
        color: '#112244',
        type: 'extra-rounded',
      },
      cornersDotOptions: {
        color: '#112244',
        type: 'extra-rounded',
      },
      backgroundOptions: {
        color: 'transparent',
      },
    });
    qr.append(el);
    return () => {
      el.innerHTML = '';
    };
  }, [data]);

  return (
    <div
      ref={containerRef}
      className="w-[184px] h-[184px] flex items-center justify-center select-none [&>svg]:block"
    />
  );
};

/* ==========================================================================
   Main Hosted Checkout Component: Payment Link | txn & Invoice Details | txn
   ========================================================================== */

export const TxnPaymentLinkPage: React.FC<TxnPaymentLinkPageProps> = ({
  initialCoinId,
  usdAmount,
  liveUnitUsdPrice,
  accountId,
  onCompletePayment,
  onCancelReturn,
}) => {
  const isOtherMode = initialCoinId === 'other';
  const onCompletePaymentRef = useRef(onCompletePayment);
  onCompletePaymentRef.current = onCompletePayment;
  const onCancelReturnRef = useRef(onCancelReturn);
  onCancelReturnRef.current = onCancelReturn;

  const [lang, setLang] = useState<TxnLanguageCode>('en');
  const [langOpen, setLangOpen] = useState(false);
  const langRef = useRef<HTMLDivElement | null>(null);

  const [coinSearch, setCoinSearch] = useState('');
  const [pickedCoinId, setPickedCoinId] = useState<string>(
    isOtherMode ? '' : initialCoinId || 'usdt'
  );
  const [selectedNetworkId, setSelectedNetworkId] = useState<string | null>(null);

  // Checkout stages: 'select' (Payment Link | txn) -> 'pending' (Invoice Details | txn)
  const [stage, setStage] = useState<'select' | 'pending'>('select');
  // Live 3-hour invoice countdown in HH:MM:SS (e.g. 02:58:03 on live app.txn.io/item/...)
  const [secondsLeft, setSecondsLeft] = useState(10683);
  const [qrExpanded, setQrExpanded] = useState(true);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);
  const [copiedField, setCopiedField] = useState<'amount' | 'address' | 'tag' | null>(null);

  const t = TXN_I18N[lang];
  const currentLangDef = TXN_LANGUAGES.find((l) => l.code === lang) ?? TXN_LANGUAGES[0];

  // Push browser history entry once on mount so Browser Back returns to XM cleanly
  useEffect(() => {
    const prevTitle = document.title;
    window.history.pushState({ txnPaymentLink: true }, '', window.location.href);
    const onPopState = () => {
      onCancelReturnRef.current();
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      document.title = prevTitle;
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  // Sync exact tab title per stage ("Payment Link | txn" -> "Invoice Details | txn")
  useEffect(() => {
    document.title = stage === 'pending' ? 'Invoice Details | txn' : 'Payment Link | txn';
  }, [stage]);

  // Close language menu on outside click & handle Escape
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (howItWorksOpen) setHowItWorksOpen(false);
        else if (langOpen) setLangOpen(false);
        else onCancelReturnRef.current();
      }
    };
    document.addEventListener('mousedown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [howItWorksOpen, langOpen]);

  // Live HH:MM:SS countdown while on Invoice Details screen
  useEffect(() => {
    if (stage !== 'pending') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [stage]);

  const activeCoin: TxnCoinDef = useMemo(() => {
    return (
      TXN_COINS.find((c) => c.id === pickedCoinId) ??
      TXN_COINS.find((c) => c.id === 'usdt') ??
      TXN_COINS[0]
    );
  }, [pickedCoinId]);

  const unitPrice = useMemo(() => {
    if (
      !isOtherMode &&
      pickedCoinId === initialCoinId &&
      liveUnitUsdPrice &&
      liveUnitUsdPrice > 0
    ) {
      return liveUnitUsdPrice;
    }
    return activeCoin.defaultUsdPrice;
  }, [isOtherMode, pickedCoinId, initialCoinId, liveUnitUsdPrice, activeCoin.defaultUsdPrice]);

  // Exact txn.io amount formatting: e.g. 100 USDT
  const formattedCryptoAmount = useMemo(() => {
    const safeUsd = usdAmount > 0 ? usdAmount : 100;
    if (!pickedCoinId && isOtherMode) {
      return String(Number(safeUsd.toFixed(2)));
    }
    const raw = safeUsd / (unitPrice > 0 ? unitPrice : 1);
    if (unitPrice <= 1.05) {
      return String(Number(raw.toFixed(2)));
    }
    if (unitPrice < 50) {
      return raw.toFixed(4).replace(/\.?0+$/, '');
    }
    return raw.toFixed(6).replace(/\.?0+$/, '');
  }, [usdAmount, pickedCoinId, isOtherMode, unitPrice]);

  const headerTicker = !pickedCoinId && isOtherMode ? 'USD' : activeCoin.ticker;

  const selectedNetwork: TxnNetworkOption | null = useMemo(() => {
    if (!selectedNetworkId) return null;
    return activeCoin.networks.find((n) => n.id === selectedNetworkId) ?? null;
  }, [activeCoin, selectedNetworkId]);

  const latestPaymentSummaryRef = useRef({
    coinName: activeCoin.displayName,
    coinTicker: activeCoin.ticker,
    networkLabel: selectedNetwork?.label ?? activeCoin.networks[0]?.label ?? 'Tron',
    cryptoAmount: formattedCryptoAmount,
  });
  latestPaymentSummaryRef.current = {
    coinName: activeCoin.displayName,
    coinTicker: activeCoin.ticker,
    networkLabel: selectedNetwork?.label ?? activeCoin.networks[0]?.label ?? 'Tron',
    cryptoAmount: formattedCryptoAmount,
  };

  // Auto-detect payment after random 60–90 seconds on Invoice Details and redirect back to previous XM page with updated balance
  useEffect(() => {
    if (stage !== 'pending') return;
    const randomDelayMs = Math.floor(60_000 + Math.random() * 30_001); // uniform 60,000ms .. 90,000ms
    const redirectTimer = window.setTimeout(() => {
      onCompletePaymentRef.current(latestPaymentSummaryRef.current);
    }, randomDelayMs);
    return () => window.clearTimeout(redirectTimer);
  }, [stage]);

  const filteredCoins = useMemo(() => {
    const q = coinSearch.trim().toLowerCase();
    if (!q) return TXN_COINS;
    return TXN_COINS.filter(
      (c) => c.displayName.toLowerCase().includes(q) || c.ticker.toLowerCase().includes(q)
    );
  }, [coinSearch]);

  // Exact HH:MM:SS format (e.g. 02:58:03)
  const formattedTimer = useMemo(() => {
    const hrs = Math.floor(secondsLeft / 3600);
    const mins = Math.floor((secondsLeft % 3600) / 60);
    const secs = secondsLeft % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(
      secs
    ).padStart(2, '0')}`;
  }, [secondsLeft]);

  const copyValue = (field: 'amount' | 'address' | 'tag', val: string) => {
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedField(field);
    window.setTimeout(() => {
      setCopiedField((curr) => (curr === field ? null : curr));
    }, 1800);
  };

  return (
    <div
      dir={currentLangDef.rtl ? 'rtl' : 'ltr'}
      style={{
        fontFamily:
          'ui-sans-serif, system-ui, sans-serif, "Apple Color Emoji", "Segoe UI Emoji", "Segoe UI Symbol", "Noto Color Emoji"',
      }}
      className="fixed inset-0 z-[100] overflow-y-auto bg-gradient-to-br from-[#f9fafb] to-[#f3f4f6] text-[#000000]"
    >
      {/* Hover-only invisible top-left corner hotzone to return to XM (0 visual clutter at rest, matching live #root) */}
      <button
        type="button"
        onClick={onCancelReturn}
        title="Return to XM"
        className="fixed top-[12px] left-[12px] z-[102] h-[30px] px-[10px] rounded-[8px] bg-white border border-[#e5e7eb] text-[#364153] text-[12px] font-medium shadow-xs flex items-center gap-[4px] opacity-0 hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
      >
        <span>← XM</span>
      </button>

      {/* ====================================================================
          CENTERED 448px HOSTED CARD (section._HostedPageLayout_1ui06_1)
         ==================================================================== */}
      <section
        aria-label={stage === 'pending' ? 'Invoice Details | txn' : 'Payment Link | txn'}
        className="w-full max-w-[448px] mx-auto my-[24px] rounded-[16px] bg-[#FFFFFF] shadow-[0_20px_25px_-5px_#0000001a,0_8px_10px_-6px_#0000001a]"
      >
        {/* a) CARD HEADER (article._HostedPageLayout__Header_1ui06_67: 448 x 72.5px) */}
        <article className="min-h-[72.5px] px-[16px] py-[12px] rounded-t-[16px] bg-[#FFFFFF] border-b border-[#f3f4f6] flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[12px] min-w-0 flex-1">
            {/* 40x40 #f3f4f6 circle (p-6) containing 28x28 black XM icon */}
            <div className="w-[40px] h-[40px] p-[6px] rounded-full bg-[#f3f4f6] flex items-center justify-center shrink-0">
              <div className="w-[28px] h-[28px] rounded-[5px] bg-[#000000] flex items-center justify-center text-white overflow-hidden">
                <XmLogoIcon className="w-[23px] h-[13.5px] text-white block" />
              </div>
            </div>

            {/* Total Amount + 100 USDT */}
            <div className="min-w-0 flex-1">
              <div className="text-[12px] leading-[18px] font-normal text-[#000000]">
                {t.totalAmount}
              </div>
              <div className="text-[24px] leading-[30.5px] font-bold text-[#0f172a] tabular-nums truncate">
                {formattedCryptoAmount} {headerTicker}
              </div>
            </div>
          </div>

          {/* Language Switcher (64 x 32: 32x32 circular flag + 24x24 chevron) */}
          <div ref={langRef} className="relative shrink-0">
            <button
              type="button"
              aria-label="Change language"
              aria-expanded={langOpen}
              onClick={() => setLangOpen((o) => !o)}
              className="w-[64px] h-[32px] inline-flex items-center justify-between rounded-full hover:opacity-90 transition-opacity cursor-pointer bg-transparent border-0 p-0"
            >
              <CircularLanguageFlag code={lang} size={32} />
              <svg
                viewBox="0 0 28 28"
                width="24"
                height="24"
                fill="none"
                className={`w-[24px] h-[24px] text-[#000000] transition-transform duration-150 ${
                  langOpen ? 'rotate-180' : ''
                }`}
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M9.21967 12.2197C9.51256 11.9268 9.98744 11.9268 10.2803 12.2197L13.75 15.6893L17.2197 12.2197C17.5126 11.9268 17.9874 11.9268 18.2803 12.2197C18.5732 12.5126 18.5732 12.9874 18.2803 13.2803L14.2803 17.2803C13.9874 17.5732 13.5126 17.5732 13.2197 17.2803L9.21967 13.2803C8.92678 12.9874 8.92678 12.5126 9.21967 12.2197Z"
                  fill="currentColor"
                />
              </svg>
            </button>

            {langOpen && (
              <div
                role="listbox"
                className="absolute right-0 mt-[8px] w-[192px] max-h-[272px] overflow-y-auto rounded-[12px] bg-white border border-[#e5e7eb] shadow-[0_12px_24px_-4px_rgba(0,0,0,0.12)] py-[6px] z-30"
              >
                {TXN_LANGUAGES.map((item) => {
                  const active = item.code === lang;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onClick={() => {
                        setLang(item.code);
                        setLangOpen(false);
                      }}
                      className={`w-full px-[12px] py-[8px] flex items-center justify-between gap-[10px] text-left text-[13.5px] transition-colors cursor-pointer bg-transparent border-0 ${
                        active
                          ? 'bg-[#eff6ff] text-[#155dfc] font-semibold'
                          : 'text-[#111827] hover:bg-[#f9fafb] font-medium'
                      }`}
                    >
                      <span className="flex items-center gap-[10px] min-w-0">
                        <CircularLanguageFlag code={item.code} size={20} />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {active && (
                        <svg
                          viewBox="0 0 20 20"
                          className="w-[16px] h-[16px] text-[#155dfc] shrink-0"
                          fill="none"
                        >
                          <path
                            d="M4.5 10.5L8.2 14.2L15.5 6.8"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </article>

        {/* ==================================================================
            STAGE 1A: MULTI-COIN PICKER (when user picked "Other" in XM)
           ================================================================== */}
        {stage === 'select' && isOtherMode && !pickedCoinId && (
          <article className="p-[16px] flex flex-col gap-[10px]">
            <div>
              <h2 className="m-0 text-[14px] leading-[20px] font-semibold text-[#000000]">
                {t.selectCrypto}
              </h2>
              <p className="m-0 mt-[2px] text-[12px] leading-[16px] text-[#6a7282]">
                {t.chooseCryptoSub}
              </p>
            </div>

            <div className="relative">
              <svg
                viewBox="0 0 20 20"
                className="w-[16px] h-[16px] text-[#9ca3af] absolute left-[12px] top-1/2 -translate-y-1/2 pointer-events-none"
                fill="none"
              >
                <circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="1.8" />
                <path
                  d="M13.5 13.5L17 17"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
              <input
                type="text"
                value={coinSearch}
                onChange={(e) => setCoinSearch(e.target.value)}
                placeholder={t.searchCrypto}
                className="w-full h-[42px] pl-[36px] pr-[12px] rounded-[12px] border border-[#e5e7eb] focus:border-[#0064FF] focus:outline-none text-[13.5px] text-[#111827] placeholder-[#9ca3af]"
              />
            </div>

            <div className="flex flex-col gap-[8px] max-h-[340px] overflow-y-auto pr-[2px]">
              {filteredCoins.map((coin) => (
                <button
                  key={coin.id}
                  type="button"
                  onClick={() => {
                    setPickedCoinId(coin.id);
                    setSelectedNetworkId(null);
                  }}
                  className="w-full h-[64px] p-[12px] rounded-[14px] border-2 border-[#e5e7eb] hover:border-[#0064FF] bg-white flex items-center justify-between gap-[12px] transition-all cursor-pointer text-left"
                >
                  <span className="flex items-center gap-[12px]">
                    <TxnCoinOrNetworkIcon icon={coin.icon} size={40} />
                    <span>
                      <span className="block text-[14px] leading-[20px] font-semibold text-[#000000]">
                        {coin.displayName}
                      </span>
                      <span className="block text-[12px] leading-[16px] font-semibold text-[#6a7282]">
                        {coin.ticker}
                      </span>
                    </span>
                  </span>
                  <svg
                    viewBox="0 0 20 20"
                    className="w-[18px] h-[18px] text-[#9ca3af]"
                    fill="none"
                  >
                    <path
                      d="M7.5 4.5L13 10L7.5 15.5"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              ))}
            </div>
          </article>
        )}

        {/* ==================================================================
            STAGE 1B: SELECT NETWORK (app.txn.io/payment-links/...)
           ================================================================== */}
        {stage === 'select' && Boolean(pickedCoinId) && (
          <article className="p-[16px] flex flex-col gap-[8px]">
            {isOtherMode && (
              <button
                type="button"
                onClick={() => {
                  setPickedCoinId('');
                  setSelectedNetworkId(null);
                }}
                className="self-start mb-[2px] inline-flex items-center gap-[5px] text-[12.5px] font-semibold text-[#155dfc] hover:text-[#1447e6] cursor-pointer bg-transparent border-0 p-0"
              >
                <span>←</span>
                <span>{t.backToCrypto}</span>
              </button>
            )}

            {/* Selected Currency Card (416 x 72px, #eff6ff, border #dbeafe, rounded-14, p-16) */}
            <div className="w-full min-h-[72px] p-[16px] rounded-[14px] bg-[#eff6ff] border border-[#dbeafe] flex items-center gap-[12px]">
              <TxnCoinOrNetworkIcon icon={activeCoin.icon} size={40} />
              <div className="min-w-0">
                <div className="text-[14px] leading-[20px] font-semibold text-[#000000]">
                  {activeCoin.displayName}
                </div>
                <div className="text-[12px] leading-[16px] font-semibold text-[#6a7282]">
                  {activeCoin.ticker}
                </div>
              </div>
            </div>

            {/* Select network heading */}
            <div className="mt-[4px] mb-[2px]">
              <h2 className="m-0 text-[14px] leading-[20px] font-semibold text-[#000000]">
                {t.selectNetwork}
              </h2>
              <p className="m-0 mt-[1px] text-[12px] leading-[16px] font-normal text-[#6a7282]">
                {t.chooseNetworkSub}
              </p>
            </div>

            {/* Network Radio Cards (416 x 64px each, gap-8px) */}
            <div role="radiogroup" aria-label={t.selectNetwork} className="flex flex-col gap-[8px]">
              {activeCoin.networks.map((net) => {
                const isSelected = selectedNetworkId === net.id;
                return (
                  <button
                    key={net.id}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => setSelectedNetworkId(net.id)}
                    className={`w-full h-[64px] p-[12px] rounded-[14px] border-2 flex items-center justify-between gap-[12px] transition-all cursor-pointer text-left ${
                      isSelected
                        ? 'border-[#0064FF] bg-[#eff6ff]'
                        : 'border-[#e5e7eb] bg-[#ffffff] hover:border-[#0064FF] hover:shadow-[0_4px_6px_-1px_rgba(0,0,0,0.08)]'
                    }`}
                  >
                    <span className="flex items-center gap-[12px] min-w-0">
                      <TxnCoinOrNetworkIcon icon={net.icon} size={40} />
                      <span className="text-[14px] leading-[20px] font-semibold text-[#000000] truncate">
                        {net.label}
                      </span>
                    </span>

                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.75"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`w-[24px] h-[24px] shrink-0 transition-colors ${
                        isSelected ? 'text-[#0064FF]' : 'text-[#d1d5dc]'
                      }`}
                    >
                      <circle cx="12" cy="12" r="10" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                  </button>
                );
              })}
            </div>

            {/* Continue to payment CTA (416 x 56px, rounded-14) */}
            <button
              type="button"
              disabled={!selectedNetwork}
              onClick={() => {
                if (!selectedNetwork) return;
                setSecondsLeft(10683);
                setQrExpanded(true);
                setStage('pending');
              }}
              className={`mt-[12px] w-full h-[56px] rounded-[14px] text-[15.4px] leading-[22px] font-semibold text-white flex items-center justify-center transition-all border-0 ${
                selectedNetwork
                  ? 'bg-[#155dfc] hover:bg-[#1447e6] shadow-[0_10px_15px_-3px_rgba(21,93,252,0.3),0_4px_6px_-4px_rgba(21,93,252,0.3)] cursor-pointer'
                  : 'bg-[#d1d5dc] cursor-not-allowed shadow-none'
              }`}
            >
              {t.continueToPayment}
            </button>
          </article>
        )}

        {/* ==================================================================
            STAGE 2: INVOICE DETAILS PAGE (app.txn.io/item/... 1:1 Pixel Clone)
           ================================================================== */}
        {stage === 'pending' && selectedNetwork && (
          <article className="p-[16px]">
            <div className="-mt-[16px] flex flex-col gap-[8px]">
              {/* b) Expiry Countdown Bar (448 x 41px, -mx-16, px-16 py-8, #f9fafb, border-b #e5e7eb) */}
              <div className="-mx-[16px] px-[16px] py-[8px] bg-[#f9fafb] border-b border-[#e5e7eb] flex items-center gap-[8px] text-[12px] text-[#364153]">
                <svg
                  viewBox="64 64 896 896"
                  focusable="false"
                  aria-hidden="true"
                  fill="currentColor"
                  className="w-[12px] h-[12px] text-[#364153] shrink-0 block"
                >
                  <path d="M512 64C264.6 64 64 264.6 64 512s200.6 448 448 448 448-200.6 448-448S759.4 64 512 64zm0 820c-205.4 0-372-166.6-372-372s166.6-372 372-372 372 166.6 372 372-166.6 372-372 372z" />
                  <path d="M686.7 638.6L544.1 535.5V288c0-4.4-3.6-8-8-8H488c-4.4 0-8 3.6-8 8v275.4c0 2.6 1.2 5 3.3 6.5l165.4 120.6c3.6 2.6 8.6 1.8 11.2-1.7l28.6-39c2.6-3.7 1.8-8.7-1.8-11.2z" />
                </svg>
                <div className="flex-1 flex items-center justify-between gap-[8px]">
                  <span className="text-[12px] leading-[18px] text-[#364153]">{t.expiresIn}</span>
                  <span className="text-[16px] leading-[24px] font-bold text-[#000000] tabular-nums">
                    {formattedTimer}
                  </span>
                </div>
              </div>

              {/* c) Step 1 Row (416 x 24px, mt-8px) */}
              <div className="mt-[8px] w-full flex items-center gap-[8px]">
                <div className="w-[24px] h-[24px] rounded-full bg-[#0044FF] text-[#FFFFFF] text-[14px] font-semibold flex items-center justify-center shrink-0">
                  1
                </div>
                <span className="flex-1 text-[18px] leading-[24px] font-semibold text-[#000000]">
                  {t.sendExactly}
                </span>
                <button
                  type="button"
                  onClick={() => setHowItWorksOpen(true)}
                  className="pt-[4px] text-[14px] leading-[16px] font-semibold text-[#155dfc] hover:text-[#1447e6] hover:underline bg-transparent border-0 px-0 pb-0 cursor-pointer shrink-0"
                >
                  {t.howDoesThisWork}
                </button>
              </div>

              {/* d) Amount Box (416 x 77.59px, mt-2px, p-12, rounded-14, #eff6ff, 2px outline #bfdbfe) */}
              <article
                style={{ outline: '2px solid oklch(88.2% 0.059 254.128)' }}
                className="mt-[2px] w-full p-[12px] rounded-[14px] bg-[#eff6ff] flex items-center justify-between gap-[12px]"
              >
                <div className="flex flex-col gap-[8px] min-w-0">
                  <div className="text-[24px] leading-[27.6px] font-bold text-[#000000] tabular-nums">
                    {formattedCryptoAmount}
                  </div>
                  <div className="text-[14px] leading-[18px] font-normal text-[#4a5565]">
                    {activeCoin.ticker}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => copyValue('amount', formattedCryptoAmount)}
                  className="h-[40px] px-[16px] rounded-[10px] bg-[#155dfc] hover:bg-[#1447e6] text-[#FFFFFF] inline-flex items-center justify-center gap-[6px] transition-colors cursor-pointer border-0 shrink-0"
                >
                  <TxnCopyIcon16 />
                  <span className="text-[16px] leading-none font-medium">
                    {copiedField === 'amount' ? t.copied : t.copy}
                  </span>
                </button>
              </article>

              {/* e) Amber Warning Disclaimer Box (416 x 60px, mt-8px, py-12 px-16, rounded-8, border-l-4 #f59e0b, #fffbeb) */}
              <div className="mt-[8px] w-full px-[16px] py-[12px] rounded-[8px] border-l-[4px] border-[#f59e0b] bg-[#fffbeb] flex items-start gap-[10px]">
                <svg
                  viewBox="64 64 896 896"
                  focusable="false"
                  aria-hidden="true"
                  fill="currentColor"
                  className="w-[18px] h-[18px] mt-[2px] text-[#da7700] shrink-0 block"
                >
                  <path d="M464 720a48 48 0 1096 0 48 48 0 10-96 0zm16-304v184c0 4.4 3.6 8 8 8h48c4.4 0 8-3.6 8-8V416c0-4.4-3.6-8-8-8h-48c-4.4 0-8 3.6-8 8zm475.7 440l-416-720c-6.2-10.7-16.9-16-27.7-16s-21.6 5.3-27.7 16l-416 720C56 877.4 71.4 904 96 904h832c24.6 0 40-26.6 27.7-48zm-783.5-27.9L512 239.9l339.8 588.2H172.2z" />
                </svg>
                <span className="text-[12px] leading-[18px] text-[#7b3306]">
                  {t.disclaimerPrefix}
                  <strong className="font-bold">{selectedNetwork.label}</strong>
                  {t.disclaimerMid}
                </span>
              </div>

              {/* f) Step 2 Row (416 x 24px, mt-8px) + Network Pill (30px height) */}
              <div className="mt-[8px] w-full flex items-center gap-[8px]">
                <div className="w-[24px] h-[24px] rounded-full bg-[#0044FF] text-[#FFFFFF] text-[14px] font-semibold flex items-center justify-center shrink-0">
                  2
                </div>
                <span className="flex-1 text-[18px] leading-[24px] font-semibold text-[#000000]">
                  {t.toThisAddress}
                </span>
              </div>

              <div className="self-start h-[30px] px-[10px] py-[4px] rounded-[10px] bg-[#f3f4f6] inline-flex items-center gap-[8px] text-[12px] leading-[18px] text-[#4a5565]">
                <span>{t.networkLabel}</span>
                <strong className="font-bold text-[#000000]">{selectedNetwork.label}</strong>
                <span
                  style={{ outline: '1px solid #e5e7eb' }}
                  className="px-[8px] py-[2px] rounded-[16px] bg-[#ffffff] text-[12px] leading-[18px] font-normal text-[#364153]"
                >
                  {activeCoin.ticker}
                </span>
              </div>

              {/* g) Address + QR Container (416 x 383px, p-12, 2px border #e5e7eb, rounded-14, #f9fafb) */}
              <div className="w-full p-[12px] rounded-[14px] border-2 border-[#e5e7eb] bg-[#f9fafb] flex flex-col gap-[12px]">
                <div className="flex items-start justify-between gap-[12px]">
                  <div
                    style={{
                      fontFamily:
                        'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
                    }}
                    className="flex-1 break-all text-[#101828] text-[14px] leading-[20px] select-all"
                  >
                    {selectedNetwork.address}
                  </div>

                  <button
                    type="button"
                    onClick={() => copyValue('address', selectedNetwork.address)}
                    className="h-[40px] px-[16px] rounded-[10px] bg-[#000000] hover:opacity-75 text-[#FFFFFF] inline-flex items-center justify-center gap-[6px] transition-opacity cursor-pointer border-0 shrink-0"
                  >
                    <TxnCopyIcon16 />
                    <span className="text-[16px] leading-none font-medium">
                      {copiedField === 'address' ? t.copied : t.copy}
                    </span>
                  </button>
                </div>

                {selectedNetwork.tagRequired && selectedNetwork.destinationTag && (
                  <div className="pt-[8px] border-t border-[#e5e7eb] flex items-center justify-between gap-[10px]">
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#6a7282]">
                        Destination Tag (Required)
                      </div>
                      <div className="font-mono text-[14px] font-semibold text-[#101828]">
                        {accountId || selectedNetwork.destinationTag}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => copyValue('tag', accountId || selectedNetwork.destinationTag!)}
                      className="h-[34px] px-[12px] rounded-[8px] bg-[#e5e7eb] hover:bg-[#d1d5dc] text-[#111827] text-[13px] font-medium border-0 cursor-pointer"
                    >
                      {copiedField === 'tag' ? t.copied : t.copy}
                    </button>
                  </div>
                )}

                {/* QR Code Accordion Section (mt-8 pt-8 border-t #e5e7eb) */}
                <div className="mt-[8px] pt-[8px] border-t border-[#e5e7eb]">
                  <button
                    type="button"
                    aria-expanded={qrExpanded}
                    onClick={() => setQrExpanded((v) => !v)}
                    className="w-full h-[40px] bg-transparent border-0 p-0 flex items-center justify-center text-[#0044FF] hover:text-[#0044FF] text-[14px] font-medium cursor-pointer"
                  >
                    {t.showQr}
                  </button>

                  {qrExpanded && (
                    <div className="mt-[12px] w-full py-[24px] rounded-[10px] border border-[#e5e7eb] bg-[#FFFFFF] flex items-center justify-center">
                      <TxnStyledQrCode data={selectedNetwork.address} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </article>
        )}

        {/* h) CARD FOOTER (article._HostedPageLayout__Footer_1ui06_137: mx-16 py-16 border-t #e5e7eb) */}
        <article className="mx-[16px] py-[16px] border-t border-[#e5e7eb] rounded-b-[16px] flex items-center justify-center gap-[6px]">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#16a34a"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-[16px] h-[16px] shrink-0"
          >
            <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
          <span className="text-[12px] leading-[18px] font-medium text-[#6a7282]">
            {t.secureFooter}
          </span>
        </article>
      </section>

      {/* ====================================================================
          "HOW DOES THIS WORK?" MODAL (Exact Ant Design Modal 448px Clone)
         ==================================================================== */}
      {howItWorksOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.howDoesThisWork}
          onClick={() => setHowItWorksOpen(false)}
          className="fixed inset-0 z-[110] bg-black/45 flex items-start justify-center pt-[100px] px-[16px]"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[448px] rounded-[8px] bg-[#ffffff] px-[24px] py-[20px] shadow-[0_6px_16px_0_rgba(0,0,0,0.08),0_3px_6px_-4px_rgba(0,0,0,0.12),0_9px_28px_8px_rgba(0,0,0,0.05)]"
          >
            {/* Ant Modal Close X (top-12 right-12 32x32) */}
            <button
              type="button"
              aria-label="Close"
              onClick={() => setHowItWorksOpen(false)}
              className="absolute top-[12px] right-[12px] w-[32px] h-[32px] rounded-[4px] bg-transparent hover:bg-black/[0.06] text-black/45 hover:text-black/88 border-0 p-0 flex items-center justify-center transition-colors cursor-pointer"
            >
              <svg
                viewBox="64 64 896 896"
                focusable="false"
                aria-hidden="true"
                fill="currentColor"
                className="w-[16px] h-[16px] block"
              >
                <path d="M799.86 166.31c.02 0 .04.02.08.06l57.69 57.7c.04.03.05.05.06.08a.12.12 0 010 .06c0 .03-.02.05-.06.09L569.93 512l287.7 287.7c.04.04.05.06.06.09a.12.12 0 010 .07c0 .02-.02.04-.06.08l-57.7 57.69c-.03.04-.05.05-.07.06a.12.12 0 01-.07 0c-.03 0-.05-.02-.09-.06L512 569.93l-287.7 287.7c-.04.04-.06.05-.09.06a.12.12 0 01-.07 0c-.02 0-.04-.02-.08-.06l-57.69-57.7c-.04-.03-.05-.05-.06-.07a.12.12 0 010-.07c0-.03.02-.05.06-.09L454.07 512l-287.7-287.7c-.04-.04-.05-.06-.06-.09a.12.12 0 010-.07c0-.02.02-.04.06-.08l57.7-57.69c.03-.04.05-.05.07-.06a.12.12 0 01.07 0c.03 0 .05.02.09.06L512 454.07l287.7-287.7c.04-.04.06-.05.09-.06a.12.12 0 01.07 0z" />
              </svg>
            </button>

            {/* Modal Header */}
            <div className="mb-[8px] pb-[12px] pr-[28px]">
              <h3 className="m-0 text-[20px] leading-[28px] font-bold text-[#000000]">
                {t.howDoesThisWork}
              </h3>
            </div>

            {/* Modal Body (3 Steps, gap-24px) */}
            <div className="py-[8px] flex flex-col gap-[24px]">
              {[
                { num: 1, title: t.howStep1Title, desc: t.howStep1Desc },
                { num: 2, title: t.howStep2Title, desc: t.howStep2Desc },
                { num: 3, title: t.howStep3Title, desc: t.howStep3Desc },
              ].map((step) => (
                <div key={step.num} className="flex items-start gap-[16px]">
                  <span className="w-[40px] h-[40px] min-w-[40px] rounded-full bg-[#dbeafe] text-[#1447e6] text-[16px] font-bold inline-flex items-center justify-center shrink-0">
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className="text-[18px] leading-[24px] font-semibold text-[#000000]">
                      {step.title}
                    </div>
                    <p className="m-0 mt-[4px] text-[14px] leading-[20px] text-[#4a5565]">
                      {step.desc}
                    </p>
                  </div>
                </div>
              ))}

              {/* Got it Button (50px height, rounded-14px, mt-8px) */}
              <button
                type="button"
                onClick={() => setHowItWorksOpen(false)}
                className="mt-[8px] w-full h-[50px] rounded-[14px] bg-[#155dfc] hover:bg-[#1447e6] text-[#ffffff] text-[15px] font-semibold border-0 transition-colors cursor-pointer"
              >
                {t.gotIt}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
