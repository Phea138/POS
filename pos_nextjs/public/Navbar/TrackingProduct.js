        function commingsoon() {
            alert("⚠️ This feature is coming soon!");
        }

        function openProductRecord() {
            window.location.href = "/POS_SYSTEM/Navbar/ProductRecord/ProductRecord.php";
        
        }
        function openWastedProduct(){
            window.location.href = "/POS_SYSTEM/Navbar/Wasted/Wasted.php";
        }

        function editOrder() {
            alert("⚠️ Please select an order first");
        }

        function openSettings() {
            alert("⚙️ Settings panel coming soon!");
        }
           const storedId = localStorage.getItem("store_id") || "—";
            const storedName = localStorage.getItem("store_name") || "—";
            document.getElementById("store_id").innerText = "Store ID: " + storedId;
            document.getElementById("shop_name").innerText = "Shop Name: " + storedName;
    