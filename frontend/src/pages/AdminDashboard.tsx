import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ModelPrice, BuyRequest, BuyRequestStatus } from "../types";
import { modelPricesApi } from "../api/modelPrices";
import { buyRequestsApi } from "../api/buyRequests";
import { adminAuth } from "../utils/adminAuth";
import "./AdminDashboard.css";

const AdminDashboard = () => {
  const navigate = useNavigate();

  // All hooks must be declared before any conditional returns
  const [activeTab, setActiveTab] = useState<"prices" | "requests">("requests");
  const [modelPrices, setModelPrices] = useState<ModelPrice[]>([]);
  const [buyRequests, setBuyRequests] = useState<BuyRequest[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Price management state
  const [showPriceForm, setShowPriceForm] = useState(false);
  const [editingPrice, setEditingPrice] = useState<ModelPrice | null>(null);
  const [priceFormData, setPriceFormData] = useState<Partial<ModelPrice>>({
    category: "iphone",
    modelCode: "",
    modelName: "",
    storageGb: undefined,
    color: "",
    buyPrice: 0,
    currency: "KRW",
    isActive: true,
  });

  // Request management state
  const [selectedStatus, setSelectedStatus] = useState<BuyRequestStatus | "">(
    ""
  );
  type ProgressFilter =
    | "all"
    | "noBank"
    | "noShipping"
    | "readyForPayout"
    | "paid";
  const [progressFilter, setProgressFilter] = useState<ProgressFilter>("all");
  const [editingRequests, setEditingRequests] = useState<
    Record<
      string,
      { finalPrice: number | ""; adminNotes: string; isSaving: boolean }
    >
  >({});
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [savingRequestId, setSavingRequestId] = useState<string | null>(null);
  const [markingPaidId, setMarkingPaidId] = useState<string | null>(null);
  const [expandedAdminId, setExpandedAdminId] = useState<string | null>(null);

  // Check authentication on mount - must be after all useState hooks
  useEffect(() => {
    if (!adminAuth.isAuthenticated()) {
      navigate("/admin", { replace: true });
      return;
    }
  }, [navigate]);

  useEffect(() => {
    // Only load data if authenticated
    if (!adminAuth.isAuthenticated()) {
      return;
    }
    if (activeTab === "prices") {
      loadModelPrices();
    } else {
      loadBuyRequests();
    }
  }, [activeTab, selectedStatus]);

  const loadModelPrices = async () => {
    setLoading(true);
    setError(null);
    try {
      const prices = await modelPricesApi.getAll(false);
      setModelPrices(prices);
    } catch (err) {
      setError("가격 정보를 불러오는데 실패했습니다.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const loadBuyRequests = async () => {
    setLoading(true);
    setError(null);
    try {
      const requests = await buyRequestsApi.getAll(selectedStatus || undefined);
      setBuyRequests(requests);
    } catch (err) {
      setError("신청 목록을 불러오는데 실패했습니다.");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreatePrice = async () => {
    try {
      await modelPricesApi.create(priceFormData as ModelPrice);
      setShowPriceForm(false);
      setPriceFormData({
        category: "iphone",
        modelCode: "",
        modelName: "",
        storageGb: undefined,
        color: "",
        buyPrice: 0,
        currency: "KRW",
        isActive: true,
      });
      loadModelPrices();
    } catch (err: any) {
      setError(err.response?.data?.message || "가격 생성에 실패했습니다.");
    }
  };

  const handleUpdatePrice = async () => {
    if (!editingPrice) return;
    try {
      await modelPricesApi.update(editingPrice._id, priceFormData);
      setEditingPrice(null);
      setShowPriceForm(false);
      setPriceFormData({
        category: "iphone",
        modelCode: "",
        modelName: "",
        storageGb: undefined,
        color: "",
        buyPrice: 0,
        currency: "KRW",
        isActive: true,
      });
      loadModelPrices();
    } catch (err: any) {
      setError(err.response?.data?.message || "가격 수정에 실패했습니다.");
    }
  };

  const handleEditPrice = (price: ModelPrice) => {
    setEditingPrice(price);
    setPriceFormData({
      category: price.category,
      modelCode: price.modelCode,
      modelName: price.modelName,
      storageGb: price.storageGb,
      color: price.color,
      buyPrice: price.buyPrice,
      currency: price.currency,
      isActive: price.isActive,
    });
    setShowPriceForm(true);
  };

  const handleDeletePrice = async (id: string) => {
    if (!confirm("정말 삭제하시겠습니까?")) return;
    try {
      await modelPricesApi.delete(id);
      loadModelPrices();
    } catch (err: any) {
      setError(err.response?.data?.message || "가격 삭제에 실패했습니다.");
    }
  };

  const handleUpdateRequestStatus = async (
    id: string,
    status: BuyRequestStatus,
    adminNotes?: string
  ) => {
    try {
      await buyRequestsApi.update(id, { status, adminNotes });
      loadBuyRequests();
    } catch (err: any) {
      setError(
        err.response?.data?.message || "신청 상태 업데이트에 실패했습니다."
      );
    }
  };

  const handleMarkPaid = async (id: string) => {
    try {
      setMarkingPaidId(id);
      setError(null);
      await buyRequestsApi.markPaid(id);
      // Update local state to reflect the paid status
      setBuyRequests((prev) =>
        prev.map((req) => (req._id === id ? { ...req, status: "paid" } : req))
      );
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err?.message ||
        "입금 완료 처리 중 오류가 발생했습니다.";
      setError(errorMessage);
    } finally {
      setMarkingPaidId(null);
    }
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("ko-KR").format(price) + "원";
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleString("ko-KR");
  };

  const getStatusBadgeClass = (status: BuyRequestStatus) => {
    const classes: Record<BuyRequestStatus, string> = {
      pending: "status-pending",
      approved: "status-approved",
      rejected: "status-rejected",
      completed: "status-completed",
      paid: "status-paid",
    };
    return classes[status];
  };

  const getStatusLabel = (status: BuyRequestStatus) => {
    const labels: Record<BuyRequestStatus, string> = {
      pending: "대기중",
      approved: "승인됨",
      rejected: "거절됨",
      completed: "완료됨",
      paid: "입금 완료",
    };
    return labels[status];
  };

  // Don't render if not authenticated - must be after all hooks
  if (!adminAuth.isAuthenticated()) {
    return null;
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-header">
        <h1>관리자 대시보드</h1>
        <div className="tabs">
          <button
            className={activeTab === "requests" ? "active" : ""}
            onClick={() => setActiveTab("requests")}
          >
            매입 신청 관리
          </button>
          <button
            className={activeTab === "prices" ? "active" : ""}
            onClick={() => setActiveTab("prices")}
          >
            가격 관리
          </button>
        </div>
      </div>

      {error && <div className="error-message">{error}</div>}
      {saveMessage && <div className="admin-save-message">{saveMessage}</div>}

      {activeTab === "prices" && (
        <div className="prices-section">
          <div className="section-header">
            <h2>모델 가격 관리</h2>
            <button
              className="btn-primary"
              onClick={() => {
                setEditingPrice(null);
                setPriceFormData({
                  category: "iphone",
                  modelCode: "",
                  modelName: "",
                  storageGb: undefined,
                  color: "",
                  buyPrice: 0,
                  currency: "KRW",
                  isActive: true,
                });
                setShowPriceForm(true);
              }}
            >
              새 가격 추가
            </button>
          </div>

          {showPriceForm && (
            <div className="price-form-modal">
              <div className="modal-content">
                <h3>{editingPrice ? "가격 수정" : "새 가격 추가"}</h3>
                <div className="form-group">
                  <label>카테고리 *</label>
                  <select
                    value={priceFormData.category}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        category: e.target.value as ModelPrice["category"],
                      })
                    }
                  >
                    <option value="iphone">iPhone</option>
                    <option value="ps5">PlayStation 5</option>
                    <option value="switch">Nintendo Switch</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>모델 코드 *</label>
                  <input
                    type="text"
                    value={priceFormData.modelCode}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        modelCode: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>모델 이름 *</label>
                  <input
                    type="text"
                    value={priceFormData.modelName}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        modelName: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>저장 용량 (GB)</label>
                  <input
                    type="number"
                    value={priceFormData.storageGb || ""}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        storageGb: e.target.value
                          ? parseInt(e.target.value)
                          : undefined,
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>색상</label>
                  <input
                    type="text"
                    value={priceFormData.color || ""}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        color: e.target.value,
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>매입가 (KRW) *</label>
                  <input
                    type="number"
                    value={priceFormData.buyPrice}
                    onChange={(e) =>
                      setPriceFormData({
                        ...priceFormData,
                        buyPrice: parseInt(e.target.value) || 0,
                      })
                    }
                  />
                </div>
                <div className="form-group">
                  <label>
                    <input
                      type="checkbox"
                      checked={priceFormData.isActive}
                      onChange={(e) =>
                        setPriceFormData({
                          ...priceFormData,
                          isActive: e.target.checked,
                        })
                      }
                    />
                    활성화
                  </label>
                </div>
                <div className="form-actions">
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setShowPriceForm(false);
                      setEditingPrice(null);
                    }}
                  >
                    취소
                  </button>
                  <button
                    className="btn-primary"
                    onClick={
                      editingPrice ? handleUpdatePrice : handleCreatePrice
                    }
                  >
                    {editingPrice ? "수정" : "생성"}
                  </button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="loading">로딩 중...</div>
          ) : (
            <div className="prices-table">
              <table>
                <thead>
                  <tr>
                    <th>카테고리</th>
                    <th>모델 코드</th>
                    <th>모델 이름</th>
                    <th>저장 용량</th>
                    <th>색상</th>
                    <th>매입가</th>
                    <th>상태</th>
                    <th>작업</th>
                  </tr>
                </thead>
                <tbody>
                  {modelPrices.map((price) => (
                    <tr key={price._id}>
                      <td>{price.category}</td>
                      <td>{price.modelCode}</td>
                      <td>{price.modelName}</td>
                      <td>{price.storageGb ? `${price.storageGb}GB` : "-"}</td>
                      <td>{price.color || "-"}</td>
                      <td>{formatPrice(price.buyPrice)}</td>
                      <td>
                        <span
                          className={`status-badge app-badge ${
                            price.isActive ? "active" : "inactive"
                          }`}
                        >
                          {price.isActive ? "활성" : "비활성"}
                        </span>
                      </td>
                      <td>
                        <button
                          className="btn-small"
                          onClick={() => handleEditPrice(price)}
                        >
                          수정
                        </button>
                        <button
                          className="btn-small btn-danger"
                          onClick={() => handleDeletePrice(price._id)}
                        >
                          삭제
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {activeTab === "requests" && (
        <div className="requests-section">
          <div className="section-header">
            <h2>매입 신청 관리</h2>
            <select
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as BuyRequestStatus | "")
              }
            >
              <option value="">전체</option>
              <option value="pending">대기중</option>
              <option value="approved">승인됨</option>
              <option value="rejected">거절됨</option>
              <option value="completed">완료됨</option>
            </select>
          </div>

          {/* Progress filter buttons */}
          <div className="admin-requests-section">
            <div className="admin-requests-inner">
              <div className="admin-requests-header">
                <div className="admin-requests-header-left">
                  <h1 className="admin-requests-title">매입 신청 관리</h1>
                  <p className="admin-requests-subtitle">
                    매입 신청을 상태별로 관리하고 입금 처리를 진행하세요.
                  </p>
                </div>
                <div className="admin-requests-filter-bar">
                  <button
                    type="button"
                    className={
                      "admin-requests-filter-button" +
                      (progressFilter === "all"
                        ? " admin-requests-filter-button--active"
                        : "")
                    }
                    onClick={() => setProgressFilter("all")}
                  >
                    전체
                  </button>

                  <button
                    type="button"
                    className={
                      "admin-requests-filter-button" +
                      (progressFilter === "noBank"
                        ? " admin-requests-filter-button--active"
                        : "")
                    }
                    onClick={() => setProgressFilter("noBank")}
                  >
                    입금정보 미제출
                  </button>

                  <button
                    type="button"
                    className={
                      "admin-requests-filter-button" +
                      (progressFilter === "noShipping"
                        ? " admin-requests-filter-button--active"
                        : "")
                    }
                    onClick={() => setProgressFilter("noShipping")}
                  >
                    기기 발송 대기
                  </button>

                  <button
                    type="button"
                    className={
                      "admin-requests-filter-button" +
                      (progressFilter === "readyForPayout"
                        ? " admin-requests-filter-button--active"
                        : "")
                    }
                    onClick={() => setProgressFilter("readyForPayout")}
                  >
                    입금 대기
                  </button>

                  <button
                    type="button"
                    className={
                      "admin-requests-filter-button" +
                      (progressFilter === "paid"
                        ? " admin-requests-filter-button--active"
                        : "")
                    }
                    onClick={() => setProgressFilter("paid")}
                  >
                    입금 완료
                  </button>
                </div>
              </div>

              {loading ? (
                <div className="loading">로딩 중...</div>
              ) : (
                <div className="requests-list">
                  {buyRequests
                    .filter((request) => {
                      const isApproved = request.status === "approved";

                      const hasBankInfo = !!(
                        request.bankName &&
                        request.bankAccount &&
                        request.bankHolder
                      );

                      const hasShippingInfo = !!(
                        request.shippingMethod &&
                        request.shippingTrackingCode &&
                        request.shippingTrackingUrl
                      );

                      const isWaitingForBankInfo = isApproved && !hasBankInfo;
                      const isWaitingForShipping =
                        isApproved && hasBankInfo && !hasShippingInfo;
                      const isReadyForPayout =
                        request.status === "approved" &&
                        hasBankInfo &&
                        hasShippingInfo;
                      const isPaid = request.status === "paid";

                      switch (progressFilter) {
                        case "noBank":
                          return isWaitingForBankInfo;
                        case "noShipping":
                          return isWaitingForShipping;
                        case "readyForPayout":
                          return isReadyForPayout;
                        case "paid":
                          return isPaid;
                        case "all":
                        default:
                          return true;
                      }
                    })
                    .map((request) => {
                      // Calculate progress status (mirroring MyRequestsPage logic)
                      const isApproved = request.status === "approved";

                      const hasBankInfo = !!(
                        request.bankName &&
                        request.bankAccount &&
                        request.bankHolder
                      );

                      const hasShippingInfo = !!(
                        request.shippingMethod &&
                        request.shippingTrackingCode &&
                        request.shippingTrackingUrl
                      );

                      let progressLabel: string;
                      if (request.status === "paid") {
                        progressLabel = "입금 완료";
                      } else if (!isApproved) {
                        progressLabel = "검수/승인 대기";
                      } else if (!hasBankInfo) {
                        progressLabel = "입금정보 제출 대기";
                      } else if (!hasShippingInfo) {
                        progressLabel = "기기 발송 대기";
                      } else {
                        progressLabel = "입금 대기";
                      }

                      const canMarkPaid =
                        request.status === "approved" &&
                        hasBankInfo &&
                        hasShippingInfo;

                      const isExpanded = expandedAdminId === request._id;

                      return (
                        <div
                          key={request._id}
                          className="admin-request-card app-card app-card--hoverable"
                        >
                          <div className="card-header-row">
                            <div className="card-header-left">
                              <div className="admin-request-title">
                                {request.modelName}
                                {request.storageGb &&
                                  ` (${request.storageGb}GB)`}
                                {request.color && ` - ${request.color}`}
                              </div>
                              <div className="admin-request-meta">
                                <span>
                                  {formatDate(request.createdAt)} |{" "}
                                  {request.customerEmail}
                                </span>
                              </div>
                            </div>

                            <div className="card-header-right">
                              <div className="card-header-price">
                                {request.finalPrice
                                  ? formatPrice(request.finalPrice)
                                  : formatPrice(request.buyPrice)}
                              </div>
                              <span
                                className={`status-badge app-badge ${getStatusBadgeClass(
                                  request.status
                                )}`}
                              >
                                {getStatusLabel(request.status)}
                              </span>
                            </div>
                          </div>

                          <div className="card-body">
                            <div className="admin-requests-progress-label">
                              진행 상태: {progressLabel}
                            </div>
                          </div>

                          <div className="card-details-toggle">
                            <button
                              type="button"
                              className="app-btn-outline card-details-toggle-button"
                              onClick={() =>
                                setExpandedAdminId(
                                  isExpanded ? null : request._id
                                )
                              }
                            >
                              {isExpanded ? "상세 접기" : "상세 펼치기"}
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="card-details">
                              <div className="admin-request-body-columns">
                                <div className="admin-request-body-col admin-request-body-col--left">
                                  <div className="admin-request-section">
                                    <div className="admin-requests-badge-group">
                                      <span
                                        className={`admin-requests-badge ${
                                          hasBankInfo
                                            ? "admin-requests-badge--success"
                                            : "admin-requests-badge--pending"
                                        }`}
                                      >
                                        {hasBankInfo
                                          ? "입금정보 제출완료"
                                          : "입금정보 미제출"}
                                      </span>
                                      <span
                                        className={`admin-requests-badge ${
                                          hasShippingInfo
                                            ? "admin-requests-badge--success"
                                            : "admin-requests-badge--pending"
                                        }`}
                                      >
                                        {hasShippingInfo
                                          ? "배송정보 제출완료"
                                          : "배송정보 미제출"}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Status history */}
                                  {request.statusHistory &&
                                    request.statusHistory.length > 0 && (
                                      <div className="admin-request-section admin-request-status-history">
                                        <div className="admin-request-status-history-title">
                                          상태 이력
                                        </div>
                                        <ul className="admin-request-status-history-list">
                                          {request.statusHistory
                                            .slice()
                                            .sort(
                                              (a, b) =>
                                                new Date(
                                                  a.changedAt
                                                ).getTime() -
                                                new Date(b.changedAt).getTime()
                                            )
                                            .map((entry, index) => (
                                              <li
                                                key={index}
                                                className="admin-request-status-history-item"
                                              >
                                                <span className="admin-request-status-history-date">
                                                  {new Date(
                                                    entry.changedAt
                                                  ).toLocaleString("ko-KR", {
                                                    year: "numeric",
                                                    month: "2-digit",
                                                    day: "2-digit",
                                                    hour: "2-digit",
                                                    minute: "2-digit",
                                                  })}
                                                </span>
                                                <span className="admin-request-status-history-status">
                                                  {getStatusLabel(entry.status)}
                                                </span>
                                              </li>
                                            ))}
                                        </ul>
                                      </div>
                                    )}
                                </div>

                                <div className="admin-request-body-col admin-request-body-col--right">
                                  <div className="admin-request-section">
                                    <p>
                                      <strong>고객:</strong>{" "}
                                      {request.customerName} |{" "}
                                      {request.customerPhone}
                                    </p>
                                    {request.imeiSerial && (
                                      <p>
                                        <strong>IMEI / 시리얼:</strong>{" "}
                                        {request.imeiSerial}
                                      </p>
                                    )}
                                    <p>
                                      <strong>영수증:</strong>{" "}
                                      {request.hasReceipt === true
                                        ? "있음"
                                        : request.hasReceipt === false
                                        ? "없음"
                                        : "-"}
                                    </p>
                                    {request.notes && (
                                      <p>
                                        <strong>메모:</strong> {request.notes}
                                      </p>
                                    )}
                                    {request.adminNotes &&
                                      !editingRequests[request._id] && (
                                        <p>
                                          <strong>관리자 메모:</strong>{" "}
                                          {request.adminNotes}
                                        </p>
                                      )}
                                    {request.photoUrls &&
                                      request.photoUrls.length > 0 && (
                                        <div className="admin-request-photos">
                                          {request.photoUrls.map(
                                            (url, index) => (
                                              <a
                                                key={index}
                                                href={url}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="admin-request-photo-thumb-link"
                                              >
                                                <img
                                                  src={url}
                                                  alt={`요청 사진 ${index + 1}`}
                                                  className="admin-request-photo-thumb"
                                                />
                                              </a>
                                            )
                                          )}
                                        </div>
                                      )}
                                  </div>

                                  {/* Display bank info if available */}
                                  {(request.bankName ||
                                    request.bankAccount ||
                                    request.bankHolder) && (
                                    <div className="admin-request-bank-info">
                                      <p>
                                        <strong>은행 정보:</strong>{" "}
                                        {request.bankName &&
                                          `은행: ${request.bankName}`}
                                        {request.bankAccount &&
                                          ` | 계좌: ${request.bankAccount}`}
                                        {request.bankHolder &&
                                          ` | 예금주: ${request.bankHolder}`}
                                      </p>
                                    </div>
                                  )}

                                  {/* Display shipping info if available */}
                                  {(request.shippingMethod ||
                                    request.shippingTrackingCode ||
                                    request.shippingTrackingUrl) && (
                                    <div className="admin-request-shipping-info">
                                      <p>
                                        <strong>배송 정보:</strong>{" "}
                                        {request.shippingMethod &&
                                          `방법: ${request.shippingMethod}`}
                                        {request.shippingTrackingCode &&
                                          ` | 운송장: ${request.shippingTrackingCode}`}
                                        {request.shippingTrackingUrl && (
                                          <span>
                                            {" "}
                                            |{" "}
                                            <a
                                              href={request.shippingTrackingUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                            >
                                              조회 링크
                                            </a>
                                          </span>
                                        )}
                                      </p>
                                    </div>
                                  )}
                                </div>
                              </div>
                              <div className="admin-request-edit-block">
                                <label className="admin-field-label">
                                  최종 매입 금액 (원)
                                </label>
                                <input
                                  type="number"
                                  className="admin-input"
                                  value={
                                    editingRequests[request._id]?.finalPrice ??
                                    request.finalPrice ??
                                    ""
                                  }
                                  onChange={(e) => {
                                    const value = e.target.value;
                                    setEditingRequests((prev) => ({
                                      ...prev,
                                      [request._id]: {
                                        finalPrice:
                                          value === "" ? "" : Number(value),
                                        adminNotes:
                                          prev[request._id]?.adminNotes ??
                                          request.adminNotes ??
                                          "",
                                        isSaving:
                                          prev[request._id]?.isSaving ?? false,
                                      },
                                    }));
                                  }}
                                  placeholder="예: 1250000"
                                />

                                <label className="admin-field-label">
                                  관리자 메모
                                </label>
                                <textarea
                                  className="admin-textarea"
                                  value={
                                    editingRequests[request._id]?.adminNotes ??
                                    request.adminNotes ??
                                    ""
                                  }
                                  onChange={(e) => {
                                    setEditingRequests((prev) => ({
                                      ...prev,
                                      [request._id]: {
                                        finalPrice:
                                          prev[request._id]?.finalPrice ??
                                          request.finalPrice ??
                                          "",
                                        adminNotes: e.target.value,
                                        isSaving:
                                          prev[request._id]?.isSaving ?? false,
                                      },
                                    }));
                                  }}
                                  rows={3}
                                  placeholder="검수 내용, 고객과의 협의 사항 등을 기록해주세요."
                                />

                                <button
                                  type="button"
                                  className="admin-button admin-button--primary"
                                  disabled={savingRequestId === request._id}
                                  onClick={async () => {
                                    // Get current values from editing state or fallback to request values
                                    const currentEdit =
                                      editingRequests[request._id];
                                    const finalPriceValue =
                                      currentEdit?.finalPrice !== undefined
                                        ? currentEdit.finalPrice
                                        : request.finalPrice ?? "";
                                    const adminNotesValue =
                                      currentEdit?.adminNotes !== undefined
                                        ? currentEdit.adminNotes
                                        : request.adminNotes ?? "";

                                    try {
                                      setSavingRequestId(request._id);
                                      setSaveMessage(null);
                                      setError(null);

                                      const updateData: {
                                        finalPrice?: number;
                                        adminNotes?: string;
                                      } = {};

                                      // Only include finalPrice if it's not empty
                                      if (
                                        finalPriceValue !== "" &&
                                        finalPriceValue !== null &&
                                        finalPriceValue !== undefined
                                      ) {
                                        updateData.finalPrice =
                                          typeof finalPriceValue === "number"
                                            ? finalPriceValue
                                            : Number(finalPriceValue);
                                      }

                                      // Always include adminNotes (even if empty, to clear it)
                                      updateData.adminNotes =
                                        adminNotesValue || undefined;

                                      await buyRequestsApi.update(
                                        request._id,
                                        updateData
                                      );

                                      // Refresh the list to show updated values
                                      await loadBuyRequests();

                                      // Show success message
                                      setSaveMessage(
                                        "요청이 성공적으로 저장되었습니다."
                                      );

                                      // Clear editing state after successful save
                                      setEditingRequests((prev) => {
                                        const next = { ...prev };
                                        delete next[request._id];
                                        return next;
                                      });

                                      // Clear success message after 3 seconds
                                      setTimeout(() => {
                                        setSaveMessage(null);
                                      }, 3000);
                                    } catch (err: any) {
                                      console.error(
                                        "Failed to update request:",
                                        err
                                      );
                                      const errorMessage =
                                        err?.response?.data?.message ||
                                        err?.message ||
                                        "요청 업데이트에 실패했습니다.";
                                      setError(errorMessage);
                                      setSaveMessage(null);
                                      setEditingRequests((prev) => ({
                                        ...prev,
                                        [request._id]: {
                                          finalPrice: finalPriceValue,
                                          adminNotes: adminNotesValue,
                                          isSaving: false,
                                        },
                                      }));
                                    } finally {
                                      setSavingRequestId(null);
                                    }
                                  }}
                                >
                                  {savingRequestId === request._id
                                    ? "저장 중..."
                                    : "저장"}
                                </button>
                              </div>

                              <div className="admin-request-actions">
                                {request.status === "pending" && (
                                  <>
                                    <button
                                      className="app-btn-primary"
                                      onClick={() =>
                                        handleUpdateRequestStatus(
                                          request._id,
                                          "approved"
                                        )
                                      }
                                    >
                                      승인
                                    </button>
                                    <button
                                      className="app-btn-outline"
                                      onClick={() =>
                                        handleUpdateRequestStatus(
                                          request._id,
                                          "rejected"
                                        )
                                      }
                                    >
                                      거절
                                    </button>
                                  </>
                                )}
                                {request.status === "approved" && (
                                  <>
                                    {canMarkPaid && (
                                      <button
                                        type="button"
                                        className="admin-requests-mark-paid-button app-btn-primary app-btn-primary--success"
                                        disabled={markingPaidId === request._id}
                                        onClick={() =>
                                          handleMarkPaid(request._id)
                                        }
                                      >
                                        {markingPaidId === request._id
                                          ? "처리 중..."
                                          : "입금 완료 처리"}
                                      </button>
                                    )}
                                    <button
                                      className="app-btn-outline"
                                      onClick={() =>
                                        handleUpdateRequestStatus(
                                          request._id,
                                          "completed"
                                        )
                                      }
                                    >
                                      완료 처리
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  {buyRequests.length === 0 && (
                    <div className="empty-state">신청이 없습니다.</div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
