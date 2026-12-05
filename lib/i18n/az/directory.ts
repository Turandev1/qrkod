// Text of the stores and fridges sections.
export const azDirectory = {
  printQr: "QR çap et",
  customers: {
    add: "Yeni mağaza",
    editTitle: "Mağazanı redaktə et",
    name: "Mağaza adı",
    address: "Ünvan",
    phone: "Telefon",
    lat: "Enlik (lat)",
    lng: "Uzunluq (lng)",
    fridges: "Soyuducular",
    search: "Ad, ünvan və ya telefon",
    archiveConfirm: "Mağaza arxivə göndərilsin?",
    nameRequired: "Mağaza adını yazın.",
    addressRequired: "Ünvanı yazın.",
    coordinatesBoth: "Enlik və uzunluğu birlikdə yazın və ya hər ikisini boş saxlayın.",
    coordinatesInvalid:
      "Koordinatlar yanlışdır. Enlik -90 ilə 90, uzunluq -180 ilə 180 arasında olmalıdır.",
    hasFridges:
      "Mağazada arxivdə olmayan soyuducular var. Əvvəlcə onları arxivə göndərin və ya başqa mağazaya köçürün.",
  },
  equipment: {
    add: "Yeni soyuducu",
    editTitle: "Soyuducunu redaktə et",
    all: "Bütün soyuducular",
    code: "Kod",
    model: "Model",
    serial: "Seriya nömrəsi",
    store: "Mağaza",
    chooseStore: "Mağazanı seçin",
    search: "Kod, model, seriya və ya mağaza",
    codeNote: "Kod avtomatik veriləcək.",
    archiveConfirm: "Soyuducu arxivə göndərilsin?",
    storeRequired: "Arxivdə olmayan mağaza seçin.",
    hasOpenTicket:
      "Soyuducunun açıq müraciəti var. Əvvəlcə müraciət bağlanmalı və ya ləğv edilməlidir.",
    storeArchived: "Soyuducunun mağazası arxivdədir. Əvvəlcə mağazanı arxivdən qaytarın.",
  },
} as const;
