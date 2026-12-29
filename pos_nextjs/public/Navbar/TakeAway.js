function loadTakeAwayOrders() {

    const storeId =
        localStorage.getItem("store_id") || "default";

    const key =
        `dineInOrders_${storeId}`;

    const orders =
        JSON.parse(localStorage.getItem(key)) || [];

    const container =
        document.getElementById("takeawayList");

    if (!container) {
        console.error("❌ takeawayList not found.");
        return;
    }

    container.innerHTML = "";

    // Show ONLY Take Away orders
    const takeawayOrders = orders.filter(order => {

        const type =
            String(order.orderType || "").toLowerCase();

        return (
            type.includes("take") ||
            type === "takeaway"
        );
    });

    console.log("=================================");
    console.log("TAKE AWAY ORDERS");
    console.log("Store:", storeId);
    console.log("All orders:", orders);
    console.log("Take Away orders:", takeawayOrders);
    console.log("=================================");

    if (takeawayOrders.length === 0) {

        container.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🛍️</div>
                <p>No Take Away Orders</p>
                <div class="sub-text">
                    Click "New" to create a Take Away order.
                </div>
            </div>
        `;

        return;
    }

    takeawayOrders.forEach(order => {

        const card =
            document.createElement("div");

        card.style.cursor = "pointer";

        card.onclick = function () {

            selectedOrderId =
                order.id;

            document
                .querySelectorAll("#takeawayList > div")
                .forEach(d => {
                    d.classList.remove("selected");
                });

            card.classList.add("selected");

            console.log(
                "Selected Take Away order:",
                order.id
            );
        };

        const status =
            String(
                order.status || "UNPAID"
            ).toUpperCase();

        const statusColor =
            status === "PAID"
                ? "#27ae60"
                : "#e74c3c";

        card.innerHTML = `

            <div class="order-number">
                <span class="order-icon">🛍️</span>
                Take Away${order.table && order.table !== "No Table" ? " · " + order.table : ""}
            </div>

            <span
                class="status-badge"
                style="
                    color:${statusColor};
                    background:${status === "PAID"
                        ? "#eafaf1"
                        : "#fef2f2"};
                "
            >
                ${status}
            </span>

            <div class="time-text">
                🕐 ${order.time || ""}
            </div>

            <div class="total-text">
                <span class="currency">$</span>
                ${parseFloat(order.total || 0).toFixed(2)}
            </div>

        `;

        container.appendChild(card);
    });
}

    // this cancel order button  
    function cancelOrder(orderId) {
        const storeId = localStorage.getItem("store_id") || "default";
        const key = `dineInOrders_${storeId}`;
        let orders = JSON.parse(localStorage.getItem(key)) || [];
        orders = orders.filter(order => order.id !== orderId);
        localStorage.setItem(key, JSON.stringify(orders));
       loadTakeAwayOrders();
    }

    // this function editorder when user not yet pay
    // function editOrder() {

    //     if (!selectedOrderId) {
    //         alert("Please select a table first");
    //         return;
    //     }

    //     const storeId = localStorage.getItem("store_id") || "default";
    //     const orders = JSON.parse(localStorage.getItem(`dineInOrders_${storeId}`)) || [];
    //     const order = orders.find(o => o.id === selectedOrderId);

    //     if (!order) {
    //         alert("Order not found");
    //         return;
    //     }

    

    //     // Save selected table
    //     localStorage.setItem("selectedTable", order.table);
    //     localStorage.setItem("orderType", order.orderType || "Dine In");
    //     window.location.href = "../StartOrder/New.html";
    //     // window.location.replace("../Navbar/DineIn.html");
    // }
    
            function editOrder() {

    if (!selectedOrderId) {
        alert("Please select a Take Away order first.");
        return;
    }

    const storeId =
        localStorage.getItem("store_id") || "default";

    const key =
        `dineInOrders_${storeId}`;

    const orders =
        JSON.parse(localStorage.getItem(key)) || [];

    const order =
        orders.find(
            o =>
                String(o.id) ===
                String(selectedOrderId)
        );

    if (!order) {
        alert("Take Away order not found.");
        return;
    }

    console.log("=================================");
    console.log("EDIT TAKE AWAY ORDER");
    console.log("Order ID:", order.id);
    console.log("Order Type:", order.orderType);
    console.log("Total:", order.total);
    console.log("=================================");

    // Remember the exact unpaid order
    localStorage.setItem(
        "selectedOrderId",
        String(order.id)
    );

    localStorage.setItem(
        "currentOrderId",
        String(order.id)
    );

    // TAKEAWAY-TABLE: keep the table number typed when the order was created
    if (order.table && order.table !== "No Table") {
        localStorage.setItem("selectedTable", order.table);
    } else {
        localStorage.removeItem("selectedTable");   // old order without a table
    }

    // IMPORTANT
    localStorage.setItem(
        "orderType",
        "Take Away"
    );

    window.location.href =
        "/POS_SYSTEM/StartOrder/New.html";
}

    function deleteItem(orderId, itemIndex) {
        const storeId = localStorage.getItem("store_id") || "default";
        const key = `dineInOrders_${storeId}`;
        let orders = JSON.parse(localStorage.getItem(key)) || [];
        orders = orders.map(order => {
            if (order.id === orderId) order.items.splice(itemIndex, 1);
            return order;
        });
        orders = orders.filter(order => order.items.length > 0);
        localStorage.setItem(key, JSON.stringify(orders));
        loadTakeAwayOrders();
    }


    // show store info from login
const storedId =
    localStorage.getItem("store_id") || "—";

const storedName =
    localStorage.getItem("store_name") || "—";

document.getElementById("store_id").innerText =
    "Store ID: " + storedId;

document.getElementById("shop_name").innerText =
    "Shop Name: " + storedName;

// redirect to login if not logged in
if (!localStorage.getItem("store_db")) {
    window.location.href = "/loginPage.html";
}

loadTakeAwayOrders();