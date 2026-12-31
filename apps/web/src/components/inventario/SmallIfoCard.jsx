import React from "react";
import "../../styles/inventarios/SmallInfoCard.css";

/**
 * SmallInfoCard
 * 
 * Props:
 * - title: string (texto superior)
 * - icon: string (emoji o ícono, ej: "🔥")
 * - label: string (texto descriptivo fijo)
 * - value: string | number (valor dinámico)
 */
export default function SmallInfoCard({ title, icon, label, value, valueColor }) {
    return (
        <div className="small-info-card">
            <div className="small-info-card__title">{title}</div>

            <div className="small-info-card__content">
                <div className="small-info-card__icon">{icon}</div> 
                <div className="small-info-card__right">
                <div className="small-info-card__label">{label}</div>
                <div className="small-info-card__value" style={valueColor ? { color: valueColor } : undefined}>{value}</div>
                </div>
            </div>
        </div>
    );
}
