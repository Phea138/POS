/* replaces Navbar/ProductRecord/ProductRecord.php + headerProduct.php
   - headerProduct.php  -> metadata (title) + the stylesheet link below
   - $backarrow (PHP)   -> the const below
   - ProductRecordScript.js is loaded unchanged (public/Navbar/ProductRecord/).
     It asks fetchProduct.php / excel.php for data: those two PHP files are NOT converted,
     next.config.ts forwards the calls to Apache. */
import type { Metadata } from 'next';
import LegacyScripts from '../components/LegacyScripts';

export const metadata: Metadata = { title: 'Product Record' };

const backarrow = '/img/arrow_back_ios_24dp_1F1F1F_FILL0_wght400_GRAD0_opsz24.png';

export default function ProductRecordPage() {
    return (
        <>
            <link rel="stylesheet" href="/Navbar/ProductRecord/ProductRecordstyle.css" />
            <div className="backButton"><a href="/tracking-product">
                <img src={backarrow} alt="Back" />
            </a></div>
        <div className="contener">

            <div className="selectdate">
                <label>Start date:</label>
                <input type="date" id="start" />

                <label>End date:</label>
                <input type="date" id="end" />

                <button id="filter">Filter</button>
                <button id="export">Export Excel</button>
            </div>

            <br />


        </div>

          <div id="result"></div>

            <LegacyScripts scripts={['/Navbar/ProductRecord/ProductRecordScript.js']} />
        </>
    );
}
