document.getElementById("filter").addEventListener("click", function () {

    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;

    const dbName = localStorage.getItem("store_db");

    console.log("=================================");
    console.log("Product Report");
    console.log("Store DB:", dbName);
    console.log("Start:", start);
    console.log("End:", end);
    console.log("=================================");


    if (!dbName) {
        alert("No store database found. Please login again.");
        return;
    }

    if (!start || !end) {
        alert("Please select start date and end date.");
        return;
    }


    fetch(
        "http://localhost:3000/api/product-report?db=" + encodeURIComponent(dbName),
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                start: start,
                end: end
            })
        }
    )

    .then(async response => {

        const text = await response.text();

        console.log("Server response:", text);

        if (!response.ok) {
            throw new Error(text);
        }

        try {
            return JSON.parse(text);
        } catch (error) {
            throw new Error(
                "Server did not return valid JSON:\n" + text
            );
        }

    })

    .then(data => {

        console.log("Product data:", data);


        if (data.error) {
            throw new Error(data.error);
        }


        let html = `
            <table border="1" cellpadding="8">

                <tr>
                    <th>Product</th>
                    <th>Total Qty</th>
                    <th>Total Revenue</th>
                    <th>Category</th>
                </tr>
        `;


        data.forEach(row => {

            html += `
                <tr>
                    <td>${row.product_name}</td>
                    <td>${row.total_qty}</td>
                    <td>${row.total_revenue}</td>
                    <td>${row.category || ""}</td>
                </tr>
            `;

        });


        html += "</table>";


        if (data.length === 0) {

            document.getElementById("result").innerHTML =
                "<p>No products found.</p>";

        } else {

            document.getElementById("result").innerHTML =
                html;

        }

    })

    .catch(error => {

        console.error("Product report error:", error);

        document.getElementById("result").innerHTML =
            "<p>Error loading product report.</p>";

    });

});


/*
    EXPORT EXCEL
*/

document.getElementById("export").addEventListener("click", function () {

    const start = document.getElementById("start").value;
    const end = document.getElementById("end").value;

    const dbName = localStorage.getItem("store_db");


    console.log("Export DB:", dbName);


    if (!dbName) {
        alert("No store database found. Please login again.");
        return;
    }

    if (!start || !end) {
        alert("Please select start date and end date.");
        return;
    }


    window.location.href =
        "http://localhost:3000/api/product-report/export?db=" +
        encodeURIComponent(dbName) +
        "&start=" +
        encodeURIComponent(start) +
        "&end=" +
        encodeURIComponent(end);

});