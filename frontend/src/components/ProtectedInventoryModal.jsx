import React from 'react';

const copy = {
  delete: ['No se puede eliminar este inventario', 'Este inventario pertenece a un período cerrado y ya forma parte de un cuadre de caja. Para proteger la información histórica, no puede eliminarse ni modificarse desde esta pantalla.'],
  edit: ['No se puede modificar este inventario', 'Este inventario pertenece a un período cerrado y ya forma parte de un cuadre de caja. Para proteger la información histórica, no puede eliminarse ni modificarse desde esta pantalla.'],
  continuity: ['No se puede eliminar este inventario', 'Este inventario es la continuación automática del último período cerrado. Su inventario inicial proviene del inventario final del cuadre anterior y es necesario para mantener la continuidad del sistema.'],
};

export default function ProtectedInventoryModal({ action = 'delete', onClose }) {
  const [title, message] = copy[action] || copy.delete;
  return <div className="modal-backdrop"><div className="card modal protected-modal" role="dialog" aria-modal="true" aria-labelledby="protected-inventory-title">
    <div className="panel-head"><div><p className="eyebrow">ACCIÓN PROTEGIDA</p><h3 id="protected-inventory-title">{title}</h3></div></div>
    <div className="alert danger" role="alert"><p>{message}</p><p>Si necesitas corregir un error, utiliza la opción &quot;Corregir último cuadre&quot; cuando esta funcionalidad esté disponible.</p></div>
    <div className="modal-actions"><button type="button" className="primary" onClick={onClose}>Entendido</button></div>
  </div></div>;
}
