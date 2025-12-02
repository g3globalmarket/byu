import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { BuyRequest, UpdateMyRequestDto } from "../types";
import { meApi } from "../api/me";
import { getUserToken } from "../auth/authStore";
import "./MyRequestsPage.css";

const MyRequestsPage = () => {
  const navigate = useNavigate();
  const [requests, setRequests] = useState<BuyRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<string, UpdateMyRequestDto>>(
    {}
  );
  const [savingId, setSavingId] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const token = getUserToken();
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    loadRequests(token);
  }, [navigate]);

  const loadRequests = async (token: string) => {
    setLoading(true);
    setError(null);
    try {
      const data = await meApi.getMyRequests(token);
      setRequests(data);
    } catch (err: any) {
      if (err?.response?.status === 401) {
        // Token expired or invalid
        navigate("/login", { replace: true });
      } else {
        setError("신청 내역을 불러오는데 실패했습니다.");
        console.error(err);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (requestId: string) => {
    const token = getUserToken();
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    const edit = editing[requestId];
    if (!edit) return;

    try {
      setSavingId(requestId);
      setSaveError(null);
      setSaveMessage(null);

      const payload: UpdateMyRequestDto = {
        bankName: edit.bankName?.trim() || undefined,
        bankAccount: edit.bankAccount?.trim() || undefined,
        bankHolder: edit.bankHolder?.trim() || undefined,
        shippingMethod: edit.shippingMethod?.trim() || undefined,
        shippingTrackingCode: edit.shippingTrackingCode?.trim() || undefined,
        shippingTrackingUrl: edit.shippingTrackingUrl?.trim() || undefined,
      };

      const updated = await meApi.updateMyRequest(token, requestId, payload);

      // Update local list of requests
      setRequests((prev) =>
        prev.map((r) => (r._id === requestId ? updated : r))
      );

      // Clear editing state for this request
      setEditing((prev) => {
        const next = { ...prev };
        delete next[requestId];
        return next;
      });

      setSaveMessage("정보가 저장되었습니다.");
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message || err?.message || "저장에 실패했습니다.";
      setSaveError(errorMessage);
      setTimeout(() => setSaveError(null), 5000);
    } finally {
      setSavingId(null);
    }
  };

  const handleChange = (
    requestId: string,
    field: keyof UpdateMyRequestDto,
    value: string
  ) => {
    setEditing((prev) => ({
      ...prev,
      [requestId]: {
        ...(prev[requestId] || {
          bankName: "",
          bankAccount: "",
          bankHolder: "",
          shippingMethod: "",
          shippingTrackingCode: "",
          shippingTrackingUrl: "",
        }),
        [field]: value,
      },
    }));
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("ko-KR", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat("ko-KR").format(price) + "원";
  };

  const getStatusLabel = (status: BuyRequest["status"]) => {
    const labels: Record<BuyRequest["status"], string> = {
      pending: "대기중",
      approved: "승인됨",
      rejected: "거절됨",
      completed: "완료됨",
      paid: "입금 완료",
    };
    return labels[status];
  };

  const getStatusBadgeClass = (status: BuyRequest["status"]) => {
    const classes: Record<BuyRequest["status"], string> = {
      pending: "status-badge--pending",
      approved: "status-badge--approved",
      rejected: "status-badge--rejected",
      completed: "status-badge--completed",
      paid: "status-badge--paid",
    };
    return classes[status];
  };

  if (loading) {
    return (
      <div className="my-requests-page">
        <div className="my-requests-inner">
          <div className="loading">로딩 중...</div>
        </div>
      </div>
    );
  }

  // Calculate summary stats
  const totalRequests = requests.length;
  const activeRequests = requests.filter(
    (r) => r.status === "approved" || r.status === "pending"
  ).length;
  const paidRequests = requests.filter((r) => r.status === "paid").length;

  return (
    <div className="my-requests-page">
      <div className="my-requests-inner">
        <div className="my-requests-header">
          <div className="my-requests-header-left">
            <h1 className="my-requests-title">내 매입 신청</h1>
            <p className="my-requests-subtitle">
              신청 상태, 입금 및 배송 진행 상황을 한눈에 확인하세요.
            </p>
          </div>
          {totalRequests > 0 && (
            <div className="my-requests-header-right">
              <span className="my-requests-summary-chip">
                총 {totalRequests}건
              </span>
              <span className="my-requests-summary-chip">
                진행 중 {activeRequests}건
              </span>
              <span className="my-requests-summary-chip">
                입금 완료 {paidRequests}건
              </span>
            </div>
          )}
        </div>

        {error && <div className="error-message">{error}</div>}

        {requests.length === 0 ? (
          <div className="empty-state">
            <div className="empty-state-icon">📱</div>
            <h2 className="empty-state-title">아직 신청 내역이 없습니다</h2>
            <p className="empty-state-text">첫 매입 신청을 만들어 보세요.</p>
          </div>
        ) : (
          <div className="my-requests-list">
            {requests.map((request) => {
              const isPaid = request.status === "paid";
              const isApproved = request.status === "approved";
              const canEdit = isApproved && !isPaid;
              const edit = editing[request._id] ?? {
                bankName: request.bankName || "",
                bankAccount: request.bankAccount || "",
                bankHolder: request.bankHolder || "",
                shippingMethod: request.shippingMethod || "",
                shippingTrackingCode: request.shippingTrackingCode || "",
                shippingTrackingUrl: request.shippingTrackingUrl || "",
              };

              // Calculate submission status for approved requests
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

              // Format submission date if present
              const submittedAt = request.shippingSubmittedAt
                ? new Date(request.shippingSubmittedAt)
                : null;

              // Calculate progress label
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

              // Calculate if form is dirty (has changes compared to original)
              const isDirty =
                (edit.bankName ?? "") !== (request.bankName ?? "") ||
                (edit.bankAccount ?? "") !== (request.bankAccount ?? "") ||
                (edit.bankHolder ?? "") !== (request.bankHolder ?? "") ||
                (edit.shippingMethod ?? "") !==
                  (request.shippingMethod ?? "") ||
                (edit.shippingTrackingCode ?? "") !==
                  (request.shippingTrackingCode ?? "") ||
                (edit.shippingTrackingUrl ?? "") !==
                  (request.shippingTrackingUrl ?? "");

              // Calculate if form has any data
              const hasAnyData = !!(
                edit.bankName ||
                edit.bankAccount ||
                edit.bankHolder ||
                edit.shippingMethod ||
                edit.shippingTrackingCode ||
                edit.shippingTrackingUrl
              );

              // Bank validation: if any bank field is filled, all three must be filled
              const hasAnyBankField = !!(
                edit.bankName ||
                edit.bankAccount ||
                edit.bankHolder
              );

              const isBankValid =
                !hasAnyBankField ||
                (!!edit.bankName && !!edit.bankAccount && !!edit.bankHolder);

              // Shipping validation: if any shipping field is filled, method + trackingCode must be filled
              const hasAnyShippingField = !!(
                edit.shippingMethod ||
                edit.shippingTrackingCode ||
                edit.shippingTrackingUrl
              );

              const isShippingValid =
                !hasAnyShippingField ||
                (!!edit.shippingMethod && !!edit.shippingTrackingCode);

              const isExpanded = expandedId === request._id;

              return (
                <div
                  key={request._id}
                  className="my-requests-card app-card app-card--hoverable"
                >
                  <div className="card-header-row">
                    <div className="card-header-left">
                      <div className="my-requests-model">
                        {request.modelName}
                        {request.storageGb && (
                          <span>
                            {" "}
                            {request.storageGb}GB
                            {request.color && ` • ${request.color}`}
                          </span>
                        )}
                      </div>
                      <div className="my-requests-meta">
                        <span>{formatDate(request.createdAt)}</span>
                        {request._id && (
                          <span className="my-requests-id">
                            ID: {request._id.slice(-8)}
                          </span>
                        )}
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
                    {/* Stepper Timeline */}
                    <div className="my-requests-stepper">
                      <div
                        className={`my-requests-step ${
                          request.status !== "pending"
                            ? "my-requests-step--done"
                            : ""
                        }`}
                      >
                        <div className="my-requests-step-circle">1</div>
                        <div className="my-requests-step-label">검수/승인</div>
                      </div>
                      <div className="my-requests-step-line" />
                      <div
                        className={`my-requests-step ${
                          hasBankInfo ? "my-requests-step--done" : ""
                        }`}
                      >
                        <div className="my-requests-step-circle">2</div>
                        <div className="my-requests-step-label">입금정보</div>
                      </div>
                      <div className="my-requests-step-line" />
                      <div
                        className={`my-requests-step ${
                          hasShippingInfo ? "my-requests-step--done" : ""
                        }`}
                      >
                        <div className="my-requests-step-circle">3</div>
                        <div className="my-requests-step-label">기기 발송</div>
                      </div>
                      <div className="my-requests-step-line" />
                      <div
                        className={`my-requests-step ${
                          request.status === "paid"
                            ? "my-requests-step--done"
                            : ""
                        }`}
                      >
                        <div className="my-requests-step-circle">4</div>
                        <div className="my-requests-step-label">입금 완료</div>
                      </div>
                    </div>
                  </div>

                  <div className="card-details-toggle">
                    <button
                      type="button"
                      className="app-btn-outline card-details-toggle-button"
                      onClick={() =>
                        setExpandedId(isExpanded ? null : request._id)
                      }
                    >
                      {isExpanded ? "상세 정보 숨기기" : "상세 정보 보기"}
                    </button>
                  </div>

                  {isExpanded && (
                    <div className="card-details">
                      {(isApproved || isPaid) && (
                        <>
                          <div className="my-requests-badge-group">
                            <span
                              className={`my-requests-badge ${
                                hasBankInfo
                                  ? "my-requests-badge--success"
                                  : "my-requests-badge--pending"
                              }`}
                            >
                              {hasBankInfo
                                ? "입금정보 제출완료"
                                : "입금정보 미제출"}
                            </span>
                            <span
                              className={`my-requests-badge ${
                                hasShippingInfo
                                  ? "my-requests-badge--success"
                                  : "my-requests-badge--pending"
                              }`}
                            >
                              {hasShippingInfo
                                ? "배송정보 제출완료"
                                : "배송정보 미제출"}
                            </span>
                          </div>

                          {submittedAt && (
                            <div className="my-requests-submitted-at">
                              <span className="my-requests-submitted-at-icon">
                                ⏰
                              </span>
                              정보 제출일:{" "}
                              {submittedAt.toLocaleString("ko-KR", {
                                year: "numeric",
                                month: "2-digit",
                                day: "2-digit",
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </div>
                          )}

                          {isPaid && (
                            <div className="my-requests-paid-info">
                              <span className="my-requests-paid-info-icon">
                                ✅
                              </span>
                              입금이 완료되었습니다. 이용해 주셔서 감사합니다.
                            </div>
                          )}
                        </>
                      )}

                      {request.adminNotes && (
                        <div className="admin-notes">
                          <strong>관리자 안내:</strong>
                          <p>{request.adminNotes}</p>
                        </div>
                      )}

                      {canEdit && (
                        <>
                          <div className="myreq-edit-block">
                            <div className="myreq-field">
                              <label className="myreq-label">은행명</label>
                              <input
                                type="text"
                                className="myreq-input"
                                value={edit.bankName ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "bankName",
                                    e.target.value
                                  )
                                }
                                placeholder="예: 국민은행"
                              />
                            </div>

                            <div className="myreq-field">
                              <label className="myreq-label">계좌번호</label>
                              <input
                                type="text"
                                className="myreq-input"
                                value={edit.bankAccount ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "bankAccount",
                                    e.target.value
                                  )
                                }
                                placeholder="예: 123456-78-901234"
                              />
                            </div>

                            <div className="myreq-field">
                              <label className="myreq-label">예금주</label>
                              <input
                                type="text"
                                className="myreq-input"
                                value={edit.bankHolder ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "bankHolder",
                                    e.target.value
                                  )
                                }
                                placeholder="예금주명"
                              />
                            </div>

                            {!isBankValid && (
                              <div className="my-requests-error">
                                <span className="my-requests-error-icon">
                                  ⚠️
                                </span>
                                은행 정보는 은행명, 계좌번호, 예금주를 모두
                                입력해야 합니다.
                              </div>
                            )}

                            <div className="myreq-field">
                              <label className="myreq-label">발송 방법</label>
                              <input
                                type="text"
                                className="myreq-input"
                                placeholder="예: 택배 / 편의점택배 / 퀵 / 직접 방문"
                                value={edit.shippingMethod ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "shippingMethod",
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            <div className="myreq-field">
                              <label className="myreq-label">운송장 번호</label>
                              <input
                                type="text"
                                className="myreq-input"
                                value={edit.shippingTrackingCode ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "shippingTrackingCode",
                                    e.target.value
                                  )
                                }
                                placeholder="운송장 번호를 입력하세요"
                              />
                            </div>

                            <div className="myreq-field">
                              <label className="myreq-label">
                                배송 조회 링크 (선택)
                              </label>
                              <input
                                type="url"
                                className="myreq-input"
                                placeholder="https://..."
                                value={edit.shippingTrackingUrl ?? ""}
                                onChange={(e) =>
                                  handleChange(
                                    request._id,
                                    "shippingTrackingUrl",
                                    e.target.value
                                  )
                                }
                              />
                            </div>

                            {!isShippingValid && (
                              <div className="my-requests-error">
                                <span className="my-requests-error-icon">
                                  ⚠️
                                </span>
                                배송 정보는 발송 방법과 운송장 번호를 모두
                                입력해야 합니다.
                              </div>
                            )}

                            {saveError && savingId === request._id && (
                              <div className="my-requests-error">
                                {saveError}
                              </div>
                            )}
                            {saveMessage && savingId === request._id && (
                              <div className="myreq-success">{saveMessage}</div>
                            )}
                          </div>

                          <div className="myreq-actions">
                            <button
                              className="myreq-save-button app-btn-primary"
                              disabled={
                                savingId === request._id ||
                                !isDirty ||
                                !hasAnyData ||
                                !isBankValid ||
                                !isShippingValid
                              }
                              onClick={() => handleSave(request._id)}
                            >
                              {savingId === request._id
                                ? "저장 중..."
                                : "정보 저장"}
                            </button>
                            <button
                              className="myreq-cancel-button app-btn-outline"
                              onClick={() => {
                                setEditing((prev) => {
                                  const next = { ...prev };
                                  delete next[request._id];
                                  return next;
                                });
                              }}
                            >
                              취소
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyRequestsPage;
