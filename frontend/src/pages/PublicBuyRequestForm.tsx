import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ModelPrice, CreateBuyRequestDto, DeviceCategory } from "../types";
import { modelPricesApi } from "../api/modelPrices";
import { buyRequestsApi } from "../api/buyRequests";
import { getUserToken } from "../auth/authStore";
import "./PublicBuyRequest.css";

// Category metadata for device images
const CATEGORY_META: Record<
  DeviceCategory,
  { label: string; description: string; imageUrl: string }
> = {
  iphone: {
    label: "iPhone 17 시리즈",
    description: "아이폰 17 / 17 플러스 / 17 프로 / 17 프로 맥스",
    imageUrl: "/images/categories/iphone17.png",
  },
  ps5: {
    label: "PlayStation 5",
    description: "디스크 / 디지털 / 슬림 모델",
    imageUrl: "/images/categories/ps5.png",
  },
  switch: {
    label: "Nintendo Switch",
    description: "OLED / 일반 / 라이트",
    imageUrl: "/images/categories/switch.png",
  },
};

interface PendingSell {
  category: DeviceCategory;
  modelPriceId: string;
  modelName: string;
  storage?: number;
  color?: string | null;
}

const PublicBuyRequestForm = () => {
  const navigate = useNavigate();
  const [modelPrices, setModelPrices] = useState<ModelPrice[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<DeviceCategory | "">(
    ""
  );
  const [selectedModelPrice, setSelectedModelPrice] =
    useState<ModelPrice | null>(null);
  const [formData, setFormData] = useState<CreateBuyRequestDto>({
    customerName: "",
    customerPhone: "",
    customerEmail: "",
    modelPriceId: "",
    notes: "",
  });
  const [imeiSerial, setImeiSerial] = useState<string>("");
  const [imeiSerialError, setImeiSerialError] = useState<string | null>(null);
  const [hasReceipt, setHasReceipt] = useState<boolean | null>(null);
  const [devicePhotos, setDevicePhotos] = useState<File[]>([]);
  const [devicePhotosError, setDevicePhotosError] = useState<string | null>(
    null
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadModelPrices();
  }, []);

  // Load pending selection from localStorage
  useEffect(() => {
    const raw = localStorage.getItem("pb-pending-sell");
    if (!raw) {
      // No data → allow form to load anyway (user might have navigated directly)
      // Don't redirect immediately - let them fill the form manually
      console.log("DEBUG form: No pending sell data in localStorage");
      return;
    }

    try {
      const pending: PendingSell = JSON.parse(raw);
      console.log("DEBUG form: Loaded pending sell data:", pending);

      if (pending.category) {
        setSelectedCategory(pending.category);
      }
      if (pending.modelPriceId) {
        setFormData((prev) => ({
          ...prev,
          modelPriceId: pending.modelPriceId,
        }));
      }
    } catch (e) {
      console.error("Failed to parse pending sell data:", e);
      // Don't redirect on parse error - just continue without pre-fill
    } finally {
      // Only remove after successful use
      localStorage.removeItem("pb-pending-sell");
    }
  }, []);

  // Find the selected model price once modelPrices are loaded
  useEffect(() => {
    if (modelPrices.length > 0 && formData.modelPriceId) {
      const model = modelPrices.find((m) => m._id === formData.modelPriceId);
      if (model) {
        setSelectedModelPrice(model);
        setSelectedCategory(model.category);
      }
    }
  }, [modelPrices, formData.modelPriceId]);

  // Check auth - ensure token is available, but don't redirect immediately
  // This allows the redirect from login to complete first
  useEffect(() => {
    const token = getUserToken();
    console.log("DEBUG form: Auth check - token exists:", !!token);

    if (!token) {
      // Only redirect if we're sure there's no token
      // Use a small delay to allow login redirect to complete
      const checkAuth = setTimeout(() => {
        const tokenAgain = getUserToken();
        if (!tokenAgain) {
          console.log(
            "DEBUG form: No token found after delay, redirecting to login"
          );
          navigate("/login?redirect=/sell/new", { replace: true });
        } else {
          console.log(
            "DEBUG form: Token found after delay, user is authenticated"
          );
        }
      }, 200);

      return () => clearTimeout(checkAuth);
    } else {
      console.log("DEBUG form: Token found immediately, user is authenticated");
    }
  }, [navigate]);

  const loadModelPrices = async () => {
    setLoading(true);
    setError(null);
    try {
      const prices = await modelPricesApi.getAll(true);
      setModelPrices(prices);
    } catch (err) {
      setError("가격 정보를 불러오는데 실패했습니다.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Validate IMEI/Serial based on category
  const validateImeiSerial = (value: string): string | null => {
    if (!value.trim()) {
      return "필수 입력 항목입니다.";
    }

    if (selectedCategory === "iphone") {
      // IMEI must be exactly 15 digits
      if (value.length !== 15) {
        return "유효한 IMEI 15자리를 입력해주세요.";
      }
      if (!/^\d+$/.test(value)) {
        return "유효한 IMEI 15자리를 입력해주세요.";
      }
    } else if (selectedCategory === "ps5" || selectedCategory === "switch") {
      // Serial number: minimum 8 characters, alphanumeric
      if (value.length < 8) {
        return "제품 시리얼 번호를 정확히 입력해주세요. (최소 8자)";
      }
      if (!/^[A-Za-z0-9]+$/.test(value)) {
        return "제품 시리얼 번호를 정확히 입력해주세요. (최소 8자)";
      }
    }

    return null;
  };

  const handleImeiSerialChange = (value: string) => {
    setImeiSerial(value);
    // Clear error when user starts typing
    if (imeiSerialError) {
      setImeiSerialError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validate IMEI/Serial
    const imeiSerialValidationError = validateImeiSerial(imeiSerial);
    if (imeiSerialValidationError) {
      setImeiSerialError(imeiSerialValidationError);
      return;
    }
    setImeiSerialError(null);

    // Validate photos
    if (devicePhotos.length < 2) {
      setDevicePhotosError("최소 2장 이상의 제품 사진을 업로드해주세요.");
      return;
    }
    setDevicePhotosError(null);

    setIsSubmitting(true);

    try {
      // Convert photos to base64 data URLs
      const photoUrls: string[] = [];
      for (const file of devicePhotos) {
        const base64 = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.onerror = reject;
          reader.readAsDataURL(file);
        });
        photoUrls.push(base64);
      }

      await buyRequestsApi.create({
        ...formData,
        imeiSerial: imeiSerial || undefined,
        hasReceipt: hasReceipt ?? undefined,
        photoUrls: photoUrls.length > 0 ? photoUrls : undefined,
      });

      // Redirect to My Requests page after successful submission
      navigate("/my-requests");
    } catch (err: any) {
      setError(
        err.response?.data?.message ||
          "신청 제출에 실패했습니다. 다시 시도해주세요."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("ko-KR").format(price) + "원";
  };

  const getCategoryLabel = (category: DeviceCategory): string => {
    const labels: Record<DeviceCategory, string> = {
      iphone: "iPhone 17 Series",
      ps5: "PlayStation 5",
      switch: "Nintendo Switch (Latest)",
    };
    return labels[category];
  };

  if (!selectedModelPrice) {
    return (
      <div className="pb-sell-form-page">
        <main className="pb-main">
          <section className="pb-card">
            <div className="loading-state">
              {loading
                ? "가격 정보를 불러오는 중..."
                : "선택된 모델 정보를 불러올 수 없습니다."}
            </div>
          </section>
        </main>
      </div>
    );
  }

  const categoryMeta = selectedCategory
    ? CATEGORY_META[selectedCategory]
    : null;

  return (
    <div className="pb-sell-form-page pb-form-page-compact">
      <main className="pb-main">
        <div className="pb-page-layout">
          {/* Left: Step navigation */}
          <aside className="pb-steps-sidebar">
            <div className="pb-step">
              <div className="pb-step-number">1</div>
              <div className="pb-step-content">
                <div className="pb-step-title">기기 선택</div>
                <div className="pb-step-desc">판매할 기기를 선택하세요</div>
              </div>
            </div>
            <div className="pb-step pb-step--active">
              <div className="pb-step-number">2</div>
              <div className="pb-step-content">
                <div className="pb-step-title">정보 입력</div>
                <div className="pb-step-desc">고객 및 기기 정보 입력</div>
              </div>
            </div>
          </aside>

          {/* Right: Form content */}
          <div className="pb-content-area">
        <section className="pb-form-layout">
          <form onSubmit={handleSubmit} className="buy-request-form">
            {/* Top: Two-column layout */}
            <div className="pb-form-layout-main">
              {/* LEFT: Device info + photo */}
              <div className="pb-form-left">
                {selectedModelPrice && (
                  <div className="pb-device-panel">
                    <div className="pb-device-panel-image">
                      {categoryMeta && (
                        <img
                          src={categoryMeta.imageUrl}
                          alt={categoryMeta.label}
                          className="pb-device-panel-img"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = "none";
                          }}
                        />
                      )}
                    </div>
                    <div className="pb-device-panel-info">
                      <div className="pb-device-panel-name">
                        {getCategoryLabel(selectedModelPrice.category)}
                      </div>
                      <div className="pb-device-panel-meta">
                        {selectedModelPrice.modelName}
                        {selectedModelPrice.storageGb &&
                          ` (${selectedModelPrice.storageGb}GB)`}
                        {selectedModelPrice.color &&
                          ` - ${selectedModelPrice.color}`}
                      </div>
                      <div className="pb-device-panel-price-label">
                        예상 매입가
                      </div>
                      <div className="pb-device-panel-price">
                        {formatPrice(selectedModelPrice.buyPrice)}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* RIGHT: Main form fields */}
              <div className="pb-form-right">
                {/* Customer info section */}
                <div className="pb-form-section">
                  <h2 className="pb-form-section-title">고객 정보</h2>
                  <div className="pb-form-grid">
                    <div className="pb-form-grid-item">
                      <div className="form-group">
                        <label htmlFor="customerName">이름 *</label>
                        <input
                          type="text"
                          id="customerName"
                          required
                          value={formData.customerName}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customerName: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>

                    <div className="pb-form-grid-item">
                      <div className="form-group">
                        <label htmlFor="customerPhone">전화번호 *</label>
                        <input
                          type="tel"
                          id="customerPhone"
                          required
                          value={formData.customerPhone}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              customerPhone: e.target.value,
                            })
                          }
                        />
                      </div>
                    </div>
                  </div>

                  <div className="form-group">
                    <label htmlFor="customerEmail">이메일 *</label>
                    <input
                      type="email"
                      id="customerEmail"
                      required
                      value={formData.customerEmail}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          customerEmail: e.target.value,
                        })
                      }
                    />
                  </div>
                </div>

                {/* Device details section */}
                <div className="pb-form-section">
                  <h2 className="pb-form-section-title">기기 정보</h2>
                  <div className="form-group">
                    <label htmlFor="imeiSerial">
                      {selectedCategory === "iphone" ? "IMEI" : "시리얼 번호"} *
                    </label>
                    <input
                      type="text"
                      id="imeiSerial"
                      required
                      value={imeiSerial}
                      onChange={(e) => handleImeiSerialChange(e.target.value)}
                      onBlur={() => {
                        if (imeiSerial) {
                          const error = validateImeiSerial(imeiSerial);
                          setImeiSerialError(error);
                        }
                      }}
                      placeholder={
                        selectedCategory === "iphone"
                          ? "IMEI 15자리 입력"
                          : "시리얼 번호 입력"
                      }
                      disabled={!selectedCategory}
                    />
                    {imeiSerialError && (
                      <div className="pb-form-error">{imeiSerialError}</div>
                    )}
                    <div className="field-helper">
                      {selectedCategory === "iphone"
                        ? "아이폰: 설정 → 일반 → 정보에서 IMEI를 확인할 수 있습니다."
                        : selectedCategory === "ps5" ||
                          selectedCategory === "switch"
                        ? "PS5/스위치: 본체 뒷면 또는 박스에 적힌 시리얼 번호를 입력해주세요."
                        : "기기를 선택하면 IMEI/시리얼 번호 입력 필드가 활성화됩니다."}
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      구매 영수증이 있으신가요?
                    </label>
                    <div className="inline-radio-group">
                      <label>
                        <input
                          type="radio"
                          name="hasReceipt"
                          value="yes"
                          checked={hasReceipt === true}
                          onChange={() => setHasReceipt(true)}
                        />
                        <span>네, 있어요</span>
                      </label>
                      <label>
                        <input
                          type="radio"
                          name="hasReceipt"
                          value="no"
                          checked={hasReceipt === false}
                          onChange={() => setHasReceipt(false)}
                        />
                        <span>아니요, 없어요</span>
                      </label>
                    </div>
                    <p className="field-helper">
                      영수증이 있으면 검수 및 입금이 더 원활하게 진행될 수
                      있습니다.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom: Full-width section for photos, memo, submit */}
            <div className="pb-form-bottom">
              {/* Photos section */}
              <div className="pb-form-section">
                <h2 className="pb-form-section-title">제품 사진</h2>
                <div className="form-group">
                  <label className="form-label">
                    제품 사진 업로드 (최소 2장 이상) *
                  </label>
                  <p className="field-helper">
                    박스, 제품 앞/뒤, 봉인 씰이 잘 보이도록 최소 2장 이상
                    업로드해주세요.
                  </p>
                  <input
                    type="file"
                    id="devicePhotos"
                    multiple
                    accept="image/*"
                    onChange={(event) => {
                      const files = event.target.files
                        ? Array.from(event.target.files)
                        : [];
                      setDevicePhotos(files);
                      if (files.length >= 2) {
                        setDevicePhotosError(null);
                      } else if (files.length > 0) {
                        setDevicePhotosError(
                          "최소 2장 이상의 제품 사진을 업로드해주세요."
                        );
                      } else {
                        setDevicePhotosError(null);
                      }
                    }}
                  />
                  {devicePhotos.length > 0 && (
                    <div className="photo-preview-list">
                      <p className="photo-count">
                        선택된 사진: {devicePhotos.length}장
                      </p>
                      <ul>
                        {devicePhotos.map((file, index) => (
                          <li key={index}>{file.name}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {devicePhotosError && (
                    <div className="pb-form-error">{devicePhotosError}</div>
                  )}
                </div>
              </div>

              {/* Notes section */}
              <div className="pb-form-section">
                <div className="form-group">
                  <label htmlFor="notes" className="pb-field-label">
                    추가 메모 (선택사항)
                  </label>
                  <textarea
                    id="notes"
                    rows={4}
                    value={formData.notes}
                    onChange={(e) =>
                      setFormData({ ...formData, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              {/* Form footer with submit */}
              <div className="pb-form-footer">
                {error && <div className="pb-form-error">{error}</div>}
                <button
                  type="submit"
                  className="pb-primary-button"
                  disabled={
                    !selectedModelPrice ||
                    isSubmitting ||
                    loading ||
                    !imeiSerial.trim() ||
                    !!imeiSerialError ||
                    devicePhotos.length < 2
                  }
                >
                  {isSubmitting ? "제출 중..." : "판매 신청 완료하기"}
                </button>
              </div>
            </div>
          </form>
        </section>
          </div>
        </div>
      </main>
    </div>
  );
};

export default PublicBuyRequestForm;
