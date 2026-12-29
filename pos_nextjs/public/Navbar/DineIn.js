         function loadDineInOrders() {
                // const orders = JSON.parse(localStorage.getItem("dineInOrders")) || [];
                const storeId = localStorage.getItem("store_id") || "default";
                const orders = JSON.parse(localStorage.getItem(`dineInOrders_${storeId}`)) || [];

                const container = document.getElementById("dineInList");
                container.innerHTML = "";

                const dineInOnly = orders.filter(o =>
                    (o.orderType || "Dine In").toLowerCase().includes("dine") &&
                    !(o.orderType || "").toLowerCase().includes("take")
                );

                dineInOnly.forEach(order => {
                    const card = document.createElement("div");
                    card.style.cursor = "pointer";
                    card.style.background = "white";
                    card.style.margin = "10px";
                    card.style.padding = "15px";
                    card.style.borderRadius = "8px";
                    card.style.boxShadow = "0 2px 6px rgba(0,0,0,.2)";

                    // card.onclick = function () {
                    //     selectedOrderId = order.id;
                    //     document.querySelectorAll("#dineInList div").forEach(d => {
                    //         d.style.border = "none";
                    //     });
                    //     card.style.border = "3px solid green";
                    // };

                    card.onclick = function () {

    selectedOrderId =
        String(order.id);

    console.log(
        "Selected DineIn Order:",
        selectedOrderId
    );

    document
        .querySelectorAll("#dineInList div")
        .forEach(d => {
            d.style.border = "none";
        });

    card.style.border =
        "3px solid green";
};

                    const splitLabel = order.splitBill
        ? `<div style="font-size:11px; color:#2563eb; font-weight:700;
                       margin-bottom:2px;">
               🔀 Split — Bill ${order.splitBill}
           </div>`
        : "";

        //             card.innerHTML = `
        //              ${splitLabel}
        //     <strong>${order.table || 'No Table'}</strong><br>
        //     <span style="color:red;font-weight:bold;">UNPAID</span><br>
        //     <small>Time: ${order.time}</small><br>
        //     <strong>Total: $${order.total}</strong>
        // `;
        const status =
    String(order.status || "UNPAID").toUpperCase();

const statusColor =
    status === "PAID"
        ? "#27ae60"
        : "#e74c3c";

card.innerHTML = `
    ${splitLabel}

    <strong>
        ${order.table || 'No Table'}
    </strong>
    <br>

    <span style="
        color:${statusColor};
        font-weight:bold;
    ">
        ${status}
    </span>

    <br>

    <small>
        Time: ${order.time}
    </small>

    <br>

    <strong>
        Total: $${order.total}
    </strong>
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
                loadDineInOrders();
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
            //         localStorage.setItem("selectedOrderId", order.id); // add one more for spit bill
            //     localStorage.setItem("orderType", order.orderType || "Dine In");
            //     window.location.href = "../StartOrder/New.html";
            //     // window.location.replace("../Navbar/DineIn.html");
            // }
            
//             function editOrder() {
//     if (!selectedOrderId) { alert("Please select a table first"); return; }
//     const storeId = localStorage.getItem("store_id") || "default";
//     const orders  = JSON.parse(localStorage.getItem(`dineInOrders_${storeId}`)) || [];
//     const order   = orders.find(o => o.id === selectedOrderId);
//     if (!order) { alert("Order not found"); return; }

//     localStorage.setItem("selectedTable",   order.table);
//     localStorage.setItem("selectedOrderId", order.id);    /* ← pass ID to New.html */
//     localStorage.setItem("orderType",       order.orderType || "Dine In");
//     window.location.href = "/POS_SYSTEM/StartOrder/New.html";
// }

            function editOrder() {

    if (!selectedOrderId) {
        alert("Please select a table first");
        return;
    }

    const storeId = localStorage.getItem("store_id") || "default";
    const key = `dineInOrders_${storeId}`;

    const orders = JSON.parse(localStorage.getItem(key)) || [];

    const order = orders.find(
        o => String(o.id) === String(selectedOrderId)
    );

    if (!order) {
        alert("Order not found");
        return;
    }

    console.log("EDIT ORDER");
    console.log("Order ID:", order.id);
    console.log("Table:", order.table);
    console.log("Split Bill:", order.splitBill || "NO");

    /*
     * Save the exact order ID.
     *
     * This is VERY important.
     * Payment will later remove this exact order,
     * instead of removing by table name.
     */
    localStorage.setItem(
        "selectedOrderId",
        String(order.id)
    );

    localStorage.setItem(
        "currentOrderId",
        String(order.id)
    );

    localStorage.setItem(
        "selectedTable",
        order.table
    );

    localStorage.setItem(
        "orderType",
        order.orderType || "Dine In"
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
                loadDineInOrders();
            }


            // show store info from login 
            const storedId = localStorage.getItem("store_id") || "—";
            const storedName = localStorage.getItem("store_name") || "—";
            document.getElementById("store_id").innerText = "Store ID: " + storedId;
            document.getElementById("shop_name").innerText = "Shop Name: " + storedName;

            // redirect to login if not logged in 
            if (!localStorage.getItem("store_db")) {
                window.location.href = "/loginPage.html";
            }
            loadDineInOrders();
    