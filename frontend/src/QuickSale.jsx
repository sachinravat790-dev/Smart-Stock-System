import { useCallback, useEffect, useRef, useState } from "react";
import { apiFetch } from "./api.js";
import { normalizeVoiceProductName, parseVoiceSaleCommand } from "./voice-sale.js";

const paymentMethods = ["CASH", "UPI", "CARD"];

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

function cents(value) {
  const match = String(value ?? "").match(/^(\d+)(?:\.(\d{1,2}))?$/);
  if (!match) return 0n;
  return BigInt(match[1]) * 100n + BigInt((match[2] || "").padEnd(2, "0"));
}

function formatMoney(value) {
  const amount = typeof value === "bigint" ? value : cents(value);
  return `₹${amount / 100n}.${String(amount % 100n).padStart(2, "0")}`;
}

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.valueOf()) ? "—" : date.toLocaleString();
}

function formatDateOnly(value) {
  if (!value) return "—";
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
  return Number.isNaN(date.valueOf())
    ? "—"
    : date.toLocaleDateString(undefined, { timeZone: "UTC" });
}

function expiryLabel(product) {
  if (!product.expiry_date) return "No expiry date";
  if (product.expiry_status === "EXPIRED") return "Expired";
  if (product.expiry_status === "EXPIRING_SOON_7_DAYS") return "Expiring in 7 days";
  if (product.expiry_status === "EXPIRING_30_DAYS") return "Expiring in 8–30 days";
  return "Safe";
}

export default function QuickSalePage({ isOwner = false }) {
  const [barcode, setBarcode] = useState("");
  const [product, setProduct] = useState(null);
  const [expiredConfirmed, setExpiredConfirmed] = useState(false);
  const [quantity, setQuantity] = useState("1");
  const [cart, setCart] = useState([]);
  const [paymentMethod, setPaymentMethod] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [searching, setSearching] = useState(false);
  const [searchingNames, setSearchingNames] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [sales, setSales] = useState([]);
  const [salesLoading, setSalesLoading] = useState(isOwner);
  const [historyError, setHistoryError] = useState("");
  const [selectedSale, setSelectedSale] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [speechLanguage, setSpeechLanguage] = useState("hi-IN");
  const [listening, setListening] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState("");
  const [pendingVoiceQuantity, setPendingVoiceQuantity] = useState("");
  const [scannerOpen, setScannerOpen] = useState(false);
  const [scannerMessage, setScannerMessage] = useState("");
  const barcodeInput = useRef(null);
  const speechRecognition = useRef(null);
  const videoPreview = useRef(null);
  const scannerControls = useRef(null);
  const scannerAttempt = useRef(0);
  const scanHandled = useRef(false);

  const loadSales = useCallback(async (signal) => {
    if (!isOwner) return;
    setSalesLoading(true);
    setHistoryError("");
    try {
      const response = await apiFetch("/api/sales/history?limit=50", {
        credentials: "same-origin",
        signal,
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not load sales history.");
      setSales(result.sales);
    } catch (loadError) {
      if (loadError.name !== "AbortError") setHistoryError(loadError.message);
    } finally {
      if (!signal.aborted) setSalesLoading(false);
    }
  }, [isOwner]);

  useEffect(() => {
    barcodeInput.current?.focus();
    if (!isOwner) return undefined;
    const controller = new AbortController();
    void loadSales(controller.signal);
    return () => controller.abort();
  }, [isOwner, loadSales]);

  useEffect(() => () => {
    speechRecognition.current?.abort();
    scannerAttempt.current += 1;
    scannerControls.current?.stop();
  }, []);

  async function lookupBarcode(value, { scanned = false } = {}) {
    setBarcode(value);
    setError("");
    setNotice("");
    setNotFound(false);
    setSearchResults([]);
    setProduct(null);
    setExpiredConfirmed(false);
    if (!value) {
      setError("Scan or enter a barcode.");
      barcodeInput.current?.focus();
      return;
    }
    setSearching(true);
    try {
      const response = await apiFetch(`/api/sales/product/${encodeURIComponent(value)}`, {
        credentials: "same-origin",
      });
      const result = await readJson(response);
      if (response.status === 404) {
        setNotFound(true);
        setError("Product not found. Search by product name.");
        return;
      }
      if (!response.ok) throw new Error(result.error || "Could not find product.");
      setProduct(result.product);
      setQuantity("1");
      if (scanned) setNotice("Barcode scanned. Review the product details before adding it.");
    } catch (lookupError) {
      setError(lookupError.message);
    } finally {
      setSearching(false);
      barcodeInput.current?.focus();
    }
  }

  function findByBarcode(event) {
    event.preventDefault();
    void lookupBarcode(barcode.trim());
  }

  async function searchByName(event) {
    event.preventDefault();
    const value = searchTerm.trim();
    setError("");
    setNotice("");
    if (!value) {
      setError("Enter a product name, barcode, category, or brand to search.");
      return;
    }
    setSearchingNames(true);
    setPendingVoiceQuantity("");
    try {
      const response = await apiFetch(`/api/sales/products?search=${encodeURIComponent(value)}`, {
        credentials: "same-origin",
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not search products.");
      setSearchResults(result.products);
      if (!result.products.length) setNotice("No matching products found.");
    } catch (searchError) {
      setError(searchError.message);
    } finally {
      setSearchingNames(false);
    }
  }

  function addProductToCart(selectedProduct, requestedQuantity, allowExpired) {
    setError("");
    setNotice("");
    if (!selectedProduct) return false;
    if (!/^\d+$/.test(String(requestedQuantity).trim()) || Number(requestedQuantity) < 1) {
      setError("Sale quantity must be a positive whole number.");
      return false;
    }
    if (selectedProduct.expiry_status === "EXPIRED" && !allowExpired) {
      setError("Confirm the expired-product warning before adding this product to the sale.");
      return false;
    }
    const requested = Number(requestedQuantity);
    const existing = cart.find((item) => item.product_id === selectedProduct.product_id);
    const combined = requested + (existing?.quantity ?? 0);
    if (selectedProduct.current_stock === 0) {
      setError("Out of stock.");
      return false;
    }
    if (combined > selectedProduct.current_stock) {
      setError(`Only ${Math.max(selectedProduct.current_stock - (existing?.quantity ?? 0), 0)} items available to add.`);
      return false;
    }
    setCart((current) => {
      const item = current.find((entry) => entry.product_id === selectedProduct.product_id);
      if (!item) return [...current, { ...selectedProduct, quantity: requested }];
      return current.map((entry) =>
        entry.product_id === selectedProduct.product_id
          ? { ...entry, quantity: entry.quantity + requested }
          : entry,
      );
    });
    setProduct(null);
    setExpiredConfirmed(false);
    setBarcode("");
    setQuantity("1");
    setPendingVoiceQuantity("");
    setSearchResults([]);
    setNotFound(false);
    setNotice(`${selectedProduct.product_name} added to cart.`);
    barcodeInput.current?.focus();
    return true;
  }

  function addToCart(event) {
    event.preventDefault();
    addProductToCart(product, quantity, expiredConfirmed);
  }

  async function searchVoiceSale(transcript) {
    const parsed = parseVoiceSaleCommand(transcript);
    if (!parsed) {
      setVoiceMessage("I could not identify a product name. Please try again or search by name.");
      return;
    }

    setError("");
    setNotice("");
    setNotFound(false);
    setProduct(null);
    setExpiredConfirmed(false);
    setSearchResults([]);
    setSearchTerm(parsed.query);
    setVoiceMessage(`Heard “${transcript}”. Looking for “${parsed.query}”…`);
    setSearchingNames(true);
    try {
      const response = await apiFetch(
        `/api/sales/products?search=${encodeURIComponent(parsed.query)}`,
        { credentials: "same-origin" },
      );
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not search products.");

      const exactMatches = result.products.filter(
        (candidate) => normalizeVoiceProductName(candidate.product_name) === normalizeVoiceProductName(parsed.query),
      );
      if (exactMatches.length === 1) {
        const candidate = exactMatches[0];
        setProduct(candidate);
        setQuantity(String(parsed.quantity));
        setSearchResults([]);
        setPendingVoiceQuantity("");
        if (candidate.expiry_status === "EXPIRED") {
          setVoiceMessage(`Found ${candidate.product_name}. Review the expiry warning and confirm before adding it.`);
          setNotice("Expired products require your confirmation before they can be added.");
        } else if (addProductToCart(candidate, String(parsed.quantity), false)) {
          setVoiceMessage(`${candidate.product_name} added to the cart. Choose payment and complete the sale manually when ready.`);
        } else {
          setVoiceMessage(`Found ${candidate.product_name}, but it could not be added. Review the message above.`);
        }
        return;
      }

      setSearchResults(result.products);
      setPendingVoiceQuantity(String(parsed.quantity));
      setNotFound(result.products.length === 0);
      setVoiceMessage(result.products.length
        ? `Found ${result.products.length} possible matches. Select the correct product; quantity ${parsed.quantity} is ready.`
        : `No products matched “${parsed.query}”. Try another product name or search manually.`);
      if (!result.products.length) setNotice("No matching products found.");
    } catch (searchError) {
      setError(searchError.message);
      setVoiceMessage("Voice search could not find a product. Please try again or search manually.");
    } finally {
      setSearchingNames(false);
    }
  }

  function startVoiceSale() {
    if (listening) {
      speechRecognition.current?.stop();
      return;
    }

    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceMessage("Voice input is not supported in this browser. You can search by typing instead.");
      return;
    }

    setError("");
    setVoiceMessage("");
    const recognition = new SpeechRecognition();
    recognition.lang = speechLanguage;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
      void searchVoiceSale(transcript);
    };
    recognition.onerror = (event) => {
      setVoiceMessage(event.error === "not-allowed" || event.error === "service-not-allowed"
        ? "Microphone permission was denied. Allow microphone access and try again."
        : "Voice input could not hear that. Please try again or search by typing.");
    };
    recognition.onend = () => {
      setListening(false);
      if (speechRecognition.current === recognition) speechRecognition.current = null;
    };
    speechRecognition.current = recognition;

    try {
      recognition.start();
      setListening(true);
    } catch {
      setVoiceMessage("Could not start voice input. Please try again.");
    }
  }

  function stopBarcodeScanner() {
    scannerAttempt.current += 1;
    scannerControls.current?.stop();
    scannerControls.current = null;
    setScannerOpen(false);
    setScannerMessage("");
  }

  async function startBarcodeScanner() {
    if (!navigator.mediaDevices?.getUserMedia) {
      setScannerOpen(true);
      setScannerMessage("Camera access is unavailable. Use the barcode field to enter the code manually.");
      return;
    }
    if (!window.isSecureContext) {
      setScannerOpen(true);
      setScannerMessage("Camera scanning requires HTTPS or localhost. You can still enter the barcode manually.");
      return;
    }

    setError("");
    setScannerOpen(true);
    setScannerMessage("Requesting camera access…");
    scanHandled.current = false;
    const attempt = ++scannerAttempt.current;
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      if (attempt !== scannerAttempt.current) return;
      const reader = new BrowserMultiFormatReader();
      const controls = await reader.decodeFromVideoDevice(
        undefined,
        videoPreview.current,
        (result) => {
          if (!result || attempt !== scannerAttempt.current || scanHandled.current) return;
          scanHandled.current = true;
          const value = result.getText().trim();
          stopBarcodeScanner();
          if (!value) {
            setError("The camera could not read a barcode. Try again or enter it manually.");
            return;
          }
          void lookupBarcode(value, { scanned: true });
        },
      );
      if (attempt !== scannerAttempt.current) {
        controls.stop();
      } else {
        scannerControls.current = controls;
        setScannerMessage("Camera is on. Point it at a product barcode.");
      }
    } catch (cameraError) {
      if (attempt !== scannerAttempt.current) return;
      const cameraMessage = cameraError.name === "NotAllowedError" || cameraError.name === "PermissionDeniedError"
        ? "Camera permission was denied. Allow camera access or enter the barcode manually."
        : cameraError.name === "NotFoundError" || cameraError.name === "DevicesNotFoundError"
          ? "No camera was found. Enter the barcode manually instead."
          : cameraError.name === "NotReadableError" || cameraError.name === "TrackStartError"
            ? "The camera is unavailable or already in use. Enter the barcode manually or try again."
            : "Could not start the camera. Enter the barcode manually or try again.";
      setScannerMessage(cameraMessage);
    }
  }

  function adjustCartItem(productId, change) {
    setCart((current) => current.map((item) =>
      item.product_id === productId
        ? { ...item, quantity: Math.max(1, Math.min(item.current_stock, item.quantity + change)) }
        : item,
    ));
  }

  async function completeSale(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    if (!cart.length) {
      setError("Add at least one product before completing the sale.");
      return;
    }
    if (!paymentMethod) {
      setError("Select a payment method.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await apiFetch("/api/sales", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map(({ product_id, quantity: itemQuantity }) => ({
            product_id,
            quantity: itemQuantity,
          })),
          payment_method: paymentMethod,
        }),
      });
      const result = await readJson(response);
      if (!response.ok) {
        if (response.status === 409) {
          await refreshCartProducts();
        }
        throw new Error(result.error || "Could not complete sale.");
      }
      setReceipt(result.sale);
      setCart([]);
      setProduct(null);
      setPaymentMethod("");
      setBarcode("");
      setSearchResults([]);
      setNotice("");
      await loadSales(new AbortController().signal);
    } catch (saleError) {
      setError(saleError.message);
    } finally {
      setSubmitting(false);
      barcodeInput.current?.focus();
    }
  }

  async function refreshCartProducts() {
    const refreshed = await Promise.all(cart.map(async (item) => {
      const response = await apiFetch(
        `/api/sales/products/${item.product_id}`,
        { credentials: "same-origin" },
      );
      if (!response.ok) return item;
      const result = await readJson(response);
      return { ...item, ...result.product };
    }));
    setCart(refreshed);
  }

  async function openSaleDetails(saleId) {
    setDetailsLoading(true);
    setHistoryError("");
    try {
      const response = await apiFetch(`/api/sales/${saleId}`, {
        credentials: "same-origin",
      });
      const result = await readJson(response);
      if (!response.ok) throw new Error(result.error || "Could not load sale details.");
      setSelectedSale(result.sale);
    } catch (detailError) {
      setHistoryError(detailError.message);
    } finally {
      setDetailsLoading(false);
    }
  }

  const cartTotal = cart.reduce(
    (sum, item) => sum + cents(item.selling_price) * BigInt(item.quantity),
    0n,
  );

  return (
    <div className="quick-sale">
      {receipt ? (
        <section className="sale-receipt content-card" aria-labelledby="sale-completed-title">
          <div className="card-icon" aria-hidden="true">✓</div>
          <p className="eyebrow">Transaction complete</p>
          <h2 id="sale-completed-title">Sale completed successfully</h2>
          <dl className="product-detail-list receipt-details">
            <Detail label="Sale ID" value={receipt.sale_id} />
            <Detail label="Date / Time" value={formatDate(receipt.sold_at)} />
            <Detail label="Payment" value={receipt.payment_method} />
            <Detail label="Sold by" value={receipt.sold_by} />
          </dl>
          <div className="sale-receipt-items">
            {receipt.items.map((item) => (
              <div className="sale-receipt-line" key={item.product_id}>
                <span>{item.product_name} · {item.quantity} × {formatMoney(item.unit_price)}</span>
                <strong>{formatMoney(item.subtotal)}</strong>
              </div>
            ))}
          </div>
          <div className="sale-total-row receipt-total">
            <strong>Total</strong><strong>{formatMoney(receipt.total_amount)}</strong>
          </div>
          <p className="locator-notice">Stock updated successfully.</p>
          <button className="primary-button" onClick={() => {
            setReceipt(null);
            window.requestAnimationFrame(() => barcodeInput.current?.focus());
          }}>
            New Sale
          </button>
        </section>
      ) : (
        <>
          <div className="inventory-toolbar">
            <div>
              <h2>Quick Sale</h2>
              <p className="inventory-subtitle">Scan a barcode, search by name, or speak a product and quantity.</p>
            </div>
          </div>

          {error && <p className="inventory-error" role="alert">{error}</p>}
          {notice && <p className="locator-notice" role="status">{notice}</p>}

          <section className="sale-card content-card" aria-labelledby="sale-barcode-title">
            <h3 id="sale-barcode-title">Find a product</h3>
            <form className="sale-barcode-form" onSubmit={findByBarcode}>
              <label className="search-field">
                <span>Barcode</span>
                <input
                  ref={barcodeInput}
                  type="search"
                  value={barcode}
                  placeholder="Scan or enter barcode"
                  autoComplete="off"
                  onChange={(event) => setBarcode(event.target.value)}
                />
              </label>
              <button className="primary-button" disabled={searching}>
                {searching ? "Searching…" : "Search barcode"}
              </button>
            </form>
            <div className="sale-assisted-controls">
              <button
                className="secondary-button"
                type="button"
                onClick={scannerOpen ? stopBarcodeScanner : startBarcodeScanner}
                aria-pressed={scannerOpen}
              >
                {scannerOpen ? "Close camera" : "Scan with camera"}
              </button>
              <button
                className={`secondary-button sale-voice-button${listening ? " listening" : ""}`}
                type="button"
                onClick={startVoiceSale}
                aria-pressed={listening}
                disabled={searchingNames}
              >
                {listening ? "Stop listening" : "Speak product & quantity"}
              </button>
              <label className="sale-voice-language">
                Voice language
                <select
                  aria-label="Voice input language"
                  value={speechLanguage}
                  onChange={(event) => setSpeechLanguage(event.target.value)}
                  disabled={listening}
                >
                  <option value="hi-IN">Hindi / Hinglish</option>
                  <option value="en-IN">English (India)</option>
                </select>
              </label>
            </div>
            <small className="sale-voice-privacy">
              Try “add 2 packets of rice” or “दो पैकेट चावल”. Browser speech recognition may process audio online; SmartStock receives only the recognized words.
            </small>
            {voiceMessage && <p className="sale-assistant-message" role="status">{voiceMessage}</p>}
            <div className="sale-scanner-panel" hidden={!scannerOpen}>
              <video ref={videoPreview} className="sale-scanner-video" autoPlay muted playsInline />
              <p role="status">{scannerMessage}</p>
              {scannerOpen && (
                <button className="text-button" type="button" onClick={stopBarcodeScanner}>
                  Stop camera
                </button>
              )}
            </div>
            {(notFound || searchResults.length > 0) && (
              <form className="sale-name-search" onSubmit={searchByName}>
                <label className="search-field">
                  <span>Search by product name</span>
                  <input
                    type="search"
                    value={searchTerm}
                    placeholder="Name, barcode, category, or brand"
                    onChange={(event) => {
                      setPendingVoiceQuantity("");
                      setVoiceMessage("");
                      setSearchTerm(event.target.value);
                    }}
                  />
                </label>
                <button className="secondary-button" disabled={searchingNames}>
                  {searchingNames ? "Searching…" : "Search products"}
                </button>
              </form>
            )}
            {searchResults.length > 0 && (
              <div className="sale-search-results" aria-label="Product search results">
                {searchResults.map((result) => (
                  <button
                    className="sale-search-result"
                    key={result.product_id}
                    onClick={() => {
                      setProduct(result);
                      setExpiredConfirmed(false);
                      setQuantity(pendingVoiceQuantity || "1");
                      setPendingVoiceQuantity("");
                      setError("");
                    }}
                  >
                    <span><strong>{result.product_name}</strong><small>{result.barcode || "No barcode"}</small></span>
                  <span>
                    {formatMoney(result.selling_price)} · Stock {result.current_stock}
                    <small>{expiryLabel(result)}</small>
                  </span>
                  </button>
                ))}
              </div>
            )}
            {product && (
              <form className="sale-product-result" onSubmit={addToCart}>
                <div className="sale-product-heading">
                  <div>
                    <p className="eyebrow">Product found</p>
                    <h3>{product.product_name}</h3>
                  </div>
                  <button className="text-button" type="button" onClick={() => {
                    setProduct(null);
                    setExpiredConfirmed(false);
                    setBarcode("");
                    barcodeInput.current?.focus();
                  }}>
                    Clear
                  </button>
                </div>
                <dl className="product-detail-list">
                  <Detail label="Barcode" value={product.barcode || "—"} />
                  <Detail label="Category" value={product.category || "—"} />
                  <Detail label="Brand" value={product.brand || "—"} />
                  <Detail label="Selling price" value={formatMoney(product.selling_price)} />
                  <Detail label="Available stock" value={product.current_stock} />
                  <Detail label="Expiry date" value={formatDateOnly(product.expiry_date)} />
                  <Detail label="Expiry status" value={expiryLabel(product)} />
                  <Detail label="Days to expiry" value={product.days_to_expiry ?? "—"} />
                  <Detail label="Location" value={product.rack_code
                    ? `Rack ${product.rack_code} · Shelf ${product.shelf_code}`
                    : "Location not assigned"} />
                </dl>
                {product.expiry_status === "EXPIRED" && (
                  <div className="sale-expiry-warning" role="alert">
                    <p>Warning: This product is expired. Review the expiry date and confirm below before adding it to the sale.</p>
                    <label className="expired-sale-confirmation">
                      <input
                        type="checkbox"
                        checked={expiredConfirmed}
                        onChange={(event) => {
                          setExpiredConfirmed(event.target.checked);
                          setError("");
                        }}
                      />
                      I have reviewed the expiry date and want to add this product to the sale.
                    </label>
                  </div>
                )}
                {product.expiry_status === "EXPIRING_SOON_7_DAYS" && (
                  <p className="sale-expiry-notice" role="status">
                    This product expires within 7 days.
                  </p>
                )}
                {product.current_stock === 0 ? (
                  <p className="sale-stock-error" role="alert">Out of stock.</p>
                ) : (
                  <div className="sale-add-controls">
                    <label>
                      Quantity
                      <input
                        type="number"
                        min="1"
                        max={product.current_stock}
                        step="1"
                        value={quantity}
                        onChange={(event) => setQuantity(event.target.value)}
                        required
                      />
                    </label>
                    <button className="primary-button" disabled={!quantity || Number(quantity) < 1}>
                      Add to Cart
                    </button>
                  </div>
                )}
              </form>
            )}
          </section>

          <section className="sale-card content-card" aria-labelledby="cart-title">
            <div className="sale-card-heading">
              <div>
                <h3 id="cart-title">Cart</h3>
                <p className="inventory-subtitle">{cart.length} products</p>
              </div>
              {cart.length > 0 && (
                <button className="text-button" onClick={() => {
                  setCart([]);
                  setError("");
                }}>Clear cart</button>
              )}
            </div>
            <div className="inventory-table-wrap">
              <table className="inventory-table sale-cart-table">
                <thead>
                  <tr><th>Product</th><th>Quantity</th><th>Price</th><th>Subtotal</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {cart.length === 0 ? (
                    <tr><td className="table-message" colSpan="5">Cart is empty.</td></tr>
                  ) : cart.map((item) => (
                    <tr key={item.product_id}>
                      <td>{item.product_name}<small className="table-secondary">{item.barcode || "No barcode"}</small></td>
                      <td>
                        <div className="sale-quantity-controls">
                          <button aria-label={`Decrease ${item.product_name}`} onClick={() => adjustCartItem(item.product_id, -1)}>−</button>
                          <strong>{item.quantity}</strong>
                          <button
                            aria-label={`Increase ${item.product_name}`}
                            disabled={item.quantity >= item.current_stock}
                            onClick={() => adjustCartItem(item.product_id, 1)}
                          >+</button>
                        </div>
                      </td>
                      <td>{formatMoney(item.selling_price)}</td>
                      <td>{formatMoney(cents(item.selling_price) * BigInt(item.quantity))}</td>
                      <td><button className="text-button" onClick={() => setCart((current) => current.filter((row) => row.product_id !== item.product_id))}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="sale-total-row">
              <strong>Total</strong><strong>{formatMoney(cartTotal)}</strong>
            </div>
            <form className="sale-checkout" onSubmit={completeSale}>
              <fieldset>
                <legend>Payment method</legend>
                <div className="sale-payment-options">
                  {paymentMethods.map((method) => (
                    <label key={method}>
                      <input
                        type="radio"
                        name="payment-method"
                        value={method}
                        checked={paymentMethod === method}
                        onChange={() => setPaymentMethod(method)}
                      />
                      {method}
                    </label>
                  ))}
                </div>
              </fieldset>
              <button className="primary-button sale-complete-button" disabled={submitting || cart.length === 0 || !paymentMethod}>
                {submitting ? "Completing sale…" : "Complete Sale"}
              </button>
            </form>
          </section>
        </>
      )}

      {isOwner && (
        <section className="sale-card content-card" aria-labelledby="sales-history-title">
          <div className="sale-card-heading">
            <div>
              <h3 id="sales-history-title">Sales history</h3>
              <p className="inventory-subtitle">Recent completed sales.</p>
            </div>
          </div>
          {historyError && <p className="inventory-error" role="alert">{historyError}</p>}
          <div className="inventory-table-wrap">
            <table className="inventory-table sales-history-table">
              <thead><tr><th>Sale ID</th><th>Total</th><th>Payment</th><th>Sold By</th><th>Date / Time</th><th>Details</th></tr></thead>
              <tbody>
                {salesLoading ? (
                  <tr><td className="table-message" colSpan="6">Loading sales…</td></tr>
                ) : sales.length === 0 ? (
                  <tr><td className="table-message" colSpan="6">No sales recorded yet.</td></tr>
                ) : sales.map((sale) => (
                  <tr key={sale.sale_id}>
                    <td>{sale.sale_id}</td>
                    <td>{formatMoney(sale.total_amount)}</td>
                    <td>{sale.payment_method}</td>
                    <td>{sale.sold_by}</td>
                    <td>{formatDate(sale.sold_at)}</td>
                    <td><button className="text-button" onClick={() => void openSaleDetails(sale.sale_id)}>View</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {isOwner && selectedSale && (
        <div className="modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSelectedSale(null);
        }}>
          <section className="product-modal details-modal" role="dialog" aria-modal="true" aria-labelledby="sale-details-title">
            <div className="modal-heading">
              <h2 id="sale-details-title">Sale details</h2>
              <button className="icon-button" aria-label="Close" onClick={() => setSelectedSale(null)}>×</button>
            </div>
            {detailsLoading ? (
              <p className="muted">Loading sale details…</p>
            ) : (
              <>
                <dl className="product-detail-list">
                  <Detail label="Sale ID" value={selectedSale.sale_id} />
                  <Detail label="Payment" value={selectedSale.payment_method} />
                  <Detail label="Sold by" value={selectedSale.sold_by} />
                  <Detail label="Date / Time" value={formatDate(selectedSale.sold_at)} />
                </dl>
                <div className="inventory-table-wrap">
                  <table className="inventory-table sale-cart-table">
                    <thead><tr><th>Product</th><th>Qty</th><th>Unit price</th><th>Subtotal</th></tr></thead>
                    <tbody>
                      {selectedSale.items.map((item) => (
                        <tr key={item.sale_item_id}>
                          <td>{item.product_name}</td>
                          <td>{item.quantity}</td>
                          <td>{formatMoney(item.unit_price)}</td>
                          <td>{formatMoney(item.subtotal)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="sale-total-row">
                  <strong>Total</strong><strong>{formatMoney(selectedSale.total_amount)}</strong>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }) {
  return <div className="detail-row"><dt>{label}</dt><dd>{value}</dd></div>;
}
