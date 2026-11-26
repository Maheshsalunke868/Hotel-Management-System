import { useEffect, useState } from 'react';
import { Plus, AlertTriangle, Boxes, BookOpen, History, SlidersHorizontal } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatCurrency, formatDateTime } from '../../utils/format';

export default function InventoryManagementPage() {
  const { user } = useAuth();
  const canEdit = ['Admin', 'Manager'].includes(user?.role);

  const [tab, setTab] = useState('ingredients');
  const [ingredients, setIngredients] = useState([]);
  const [recipes, setRecipes] = useState([]);
  const [foods, setFoods] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const [ingModal, setIngModal] = useState(false);
  const [editingIng, setEditingIng] = useState(null);
  const [ingForm, setIngForm] = useState({
    name: '',
    unit: 'kg',
    currentStock: 0,
    minStockLevel: 5,
    costPerUnit: 0,
    supplier: '',
  });

  const [adjustTarget, setAdjustTarget] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ type: 'restock', quantity: 1, reason: '' });

  const [historyTarget, setHistoryTarget] = useState(null);

  const [recipeModal, setRecipeModal] = useState(false);
  const [recipeForm, setRecipeForm] = useState({
    foodId: '',
    notes: '',
    ingredients: [{ ingredient: '', quantityRequired: 0.1, unit: 'kg' }],
  });

  const loadData = async () => {
    setLoading(true);
    try {
      const [ingRes, recRes, foodRes] = await Promise.all([
        api.get('/inventory/ingredients', { params: { lowStock: lowStockOnly ? 'true' : undefined } }),
        api.get('/inventory/recipes'),
        api.get('/foods', { params: { limit: 100 } }),
      ]);
      setIngredients(ingRes.data.data || []);
      setRecipes(recRes.data.data || []);
      setFoods(foodRes.data.data || []);
      if (canEdit) {
        const supRes = await api.get('/suppliers');
        setSuppliers(supRes.data.data || []);
      }
    } catch {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [lowStockOnly]);

  const openIngModal = (ing = null) => {
    setEditingIng(ing);
    if (ing) {
      setIngForm({
        name: ing.name,
        unit: ing.unit,
        currentStock: ing.currentStock,
        minStockLevel: ing.minStockLevel,
        costPerUnit: ing.costPerUnit,
        supplier: ing.supplier?._id || '',
      });
    } else {
      setIngForm({ name: '', unit: 'kg', currentStock: 10, minStockLevel: 5, costPerUnit: 100, supplier: '' });
    }
    setIngModal(true);
  };

  const handleSaveIng = async (e) => {
    e.preventDefault();
    try {
      if (editingIng) {
        await api.put(`/inventory/ingredients/${editingIng._id}`, ingForm);
        toast.success('Ingredient updated');
      } else {
        await api.post('/inventory/ingredients', ingForm);
        toast.success('Ingredient added');
      }
      setIngModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Save failed');
    }
  };

  const handleAdjustStock = async (e) => {
    e.preventDefault();
    try {
      await api.patch(`/inventory/ingredients/${adjustTarget._id}/adjust`, adjustForm);
      toast.success('Stock adjusted');
      setAdjustTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Adjustment failed');
    }
  };

  const openRecipeModal = (existing = null) => {
    if (existing) {
      setRecipeForm({
        foodId: existing.food?._id || '',
        notes: existing.notes || '',
        ingredients: existing.ingredients.map((i) => ({
          ingredient: i.ingredient?._id || i.ingredient,
          quantityRequired: i.quantityRequired,
          unit: i.unit,
        })),
      });
    } else {
      setRecipeForm({
        foodId: foods[0]?._id || '',
        notes: '',
        ingredients: [
          {
            ingredient: ingredients[0]?._id || '',
            quantityRequired: 0.2,
            unit: ingredients[0]?.unit || 'kg',
          },
        ],
      });
    }
    setRecipeModal(true);
  };

  const handleSaveRecipe = async (e) => {
    e.preventDefault();
    try {
      await api.post('/inventory/recipes', recipeForm);
      toast.success('Recipe saved! Completed orders will auto-deduct these ingredients.');
      setRecipeModal(false);
      loadData();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save recipe');
    }
  };

  if (loading) return <LoadingSpinner text="Loading inventory & recipes..." />;

  const lowCount = ingredients.filter((i) => i.currentStock <= i.minStockLevel).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Inventory & Recipe Management</h1>
          <p className="text-sm text-slate-500">
            Track ingredient stock, low-stock alerts, adjustment audit logs, and automatic order recipe deductions.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => openRecipeModal()}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <BookOpen className="h-4 w-4 text-orange-500" />
            Add / Edit Recipe
          </button>
          {canEdit && (
            <button
              onClick={() => openIngModal()}
              className="inline-flex items-center gap-2 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-600"
            >
              <Plus className="h-4 w-4" />
              Add Ingredient
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setTab('ingredients')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
              tab === 'ingredients' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Boxes className="h-4 w-4" />
            Ingredients ({ingredients.length})
          </button>
          <button
            onClick={() => setTab('recipes')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-bold ${
              tab === 'recipes' ? 'bg-[#0f172a] text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <BookOpen className="h-4 w-4" />
            Food Recipes ({recipes.length})
          </button>
        </div>

        {tab === 'ingredients' && (
          <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3 py-1.5 cursor-pointer">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
              className="accent-orange-500"
            />
            Show Low Stock Only ({lowCount})
          </label>
        )}
      </div>

      {tab === 'ingredients' ? (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Ingredient</th>
                <th className="px-4 py-3">Current Stock</th>
                <th className="px-4 py-3">Min Level</th>
                <th className="px-4 py-3">Cost / Unit</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ingredients.map((ing) => {
                const isLow = ing.currentStock <= ing.minStockLevel;
                return (
                  <tr key={ing._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{ing.name}</p>
                      <p className="text-xs text-slate-500">{ing.sku}</p>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      {ing.currentStock} {ing.unit}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {ing.minStockLevel} {ing.unit}
                    </td>
                    <td className="px-4 py-3">{formatCurrency(ing.costPerUnit)}</td>
                    <td className="px-4 py-3">
                      {isLow ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                          <AlertTriangle className="h-3 w-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                          Healthy
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-1.5">
                      <button
                        onClick={() => {
                          setAdjustTarget(ing);
                          setAdjustForm({ type: 'restock', quantity: 5, reason: '' });
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-700 hover:bg-orange-100"
                      >
                        <SlidersHorizontal className="h-3 w-3" /> Adjust
                      </button>
                      <button
                        onClick={() => setHistoryTarget(ing)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                      >
                        <History className="h-3 w-3" /> History
                      </button>
                      {canEdit && (
                        <button
                          onClick={() => openIngModal(ing)}
                          className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {recipes.map((rec) => (
            <div key={rec._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between">
                <h3 className="font-bold text-slate-900">{rec.food?.name || 'Food Item'}</h3>
                <button
                  onClick={() => openRecipeModal(rec)}
                  className="text-xs font-bold text-orange-600 hover:underline"
                >
                  Edit
                </button>
              </div>
              {rec.notes && <p className="mt-1 text-xs text-slate-500">{rec.notes}</p>}
              <ul className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                {rec.ingredients.map((item, idx) => (
                  <li key={idx} className="flex justify-between text-slate-700">
                    <span>{item.ingredient?.name || 'Ingredient'}</span>
                    <span className="font-bold">
                      {item.quantityRequired} {item.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Ingredient Modal */}
      <Modal
        isOpen={ingModal}
        onClose={() => setIngModal(false)}
        title={editingIng ? 'Edit Ingredient' : 'Add Ingredient'}
      >
        <form onSubmit={handleSaveIng} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600">Name</label>
              <input
                type="text"
                required
                value={ingForm.name}
                onChange={(e) => setIngForm({ ...ingForm, name: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Unit</label>
              <select
                value={ingForm.unit}
                onChange={(e) => setIngForm({ ...ingForm, unit: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                {['kg', 'g', 'l', 'ml', 'pcs', 'dozen', 'pack'].map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Min Stock Level
              </label>
              <input
                type="number"
                step="0.1"
                required
                value={ingForm.minStockLevel}
                onChange={(e) => setIngForm({ ...ingForm, minStockLevel: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            {!editingIng && (
              <div>
                <label className="block text-xs font-semibold uppercase text-slate-600">
                  Initial Stock
                </label>
                <input
                  type="number"
                  step="0.1"
                  required
                  value={ingForm.currentStock}
                  onChange={(e) => setIngForm({ ...ingForm, currentStock: Number(e.target.value) })}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            )}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Cost / Unit (₹)
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={ingForm.costPerUnit}
                onChange={(e) => setIngForm({ ...ingForm, costPerUnit: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-xs font-semibold uppercase text-slate-600">Supplier</label>
              <select
                value={ingForm.supplier}
                onChange={(e) => setIngForm({ ...ingForm, supplier: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">None</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.companyName}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIngModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white"
            >
              Save
            </button>
          </div>
        </form>
      </Modal>

      {/* Adjust Stock Modal */}
      <Modal
        isOpen={Boolean(adjustTarget)}
        onClose={() => setAdjustTarget(null)}
        title={`Adjust Stock — ${adjustTarget?.name || ''}`}
      >
        <form onSubmit={handleAdjustStock} className="space-y-4">
          <p className="text-xs text-slate-600">
            Current Stock:{' '}
            <span className="font-bold text-slate-900">
              {adjustTarget?.currentStock} {adjustTarget?.unit}
            </span>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">Type</label>
              <select
                value={adjustForm.type}
                onChange={(e) => setAdjustForm({ ...adjustForm, type: e.target.value })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="restock">Restock (+)</option>
                <option value="wastage">Wastage (-)</option>
                <option value="deduction">Manual Deduction (-)</option>
                <option value="adjustment">Manual Adjustment (+/-)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600">
                Quantity ({adjustTarget?.unit})
              </label>
              <input
                type="number"
                step="0.01"
                required
                value={adjustForm.quantity}
                onChange={(e) => setAdjustForm({ ...adjustForm, quantity: Number(e.target.value) })}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <input
            type="text"
            placeholder="Reason for adjustment..."
            value={adjustForm.reason}
            onChange={(e) => setAdjustForm({ ...adjustForm, reason: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAdjustTarget(null)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white"
            >
              Apply Adjustment
            </button>
          </div>
        </form>
      </Modal>

      {/* Stock Adjustment History Modal */}
      <Modal
        isOpen={Boolean(historyTarget)}
        onClose={() => setHistoryTarget(null)}
        title={`Stock History — ${historyTarget?.name || ''}`}
      >
        <div className="max-h-80 overflow-y-auto space-y-2">
          {(historyTarget?.stockAdjustments || []).length === 0 ? (
            <p className="text-sm text-slate-500">No adjustments logged yet.</p>
          ) : (
            [...historyTarget.stockAdjustments].reverse().map((h, i) => (
              <div key={i} className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs">
                <div className="flex justify-between font-bold">
                  <span className="uppercase text-orange-600">{h.type}</span>
                  <span>
                    {h.quantity > 0 ? `+${h.quantity}` : h.quantity} {historyTarget.unit}
                  </span>
                </div>
                <p className="mt-1 text-slate-600">{h.reason}</p>
                <p className="mt-0.5 text-[11px] text-slate-400">
                  {h.previousStock} → {h.newStock} {historyTarget.unit} • {formatDateTime(h.adjustedAt)}
                </p>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Recipe Builder Modal */}
      <Modal
        isOpen={recipeModal}
        onClose={() => setRecipeModal(false)}
        title="Configure Food Recipe"
        subtitle="Ingredients are automatically deducted when an order reaches Completed status."
      >
        <form onSubmit={handleSaveRecipe} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase text-slate-600">Food Item</label>
            <select
              required
              value={recipeForm.foodId}
              onChange={(e) => setRecipeForm({ ...recipeForm, foodId: e.target.value })}
              className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              {foods.map((f) => (
                <option key={f._id} value={f._id}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase text-slate-600">
              Ingredients per 1 serving
            </label>
            {recipeForm.ingredients.map((row, idx) => (
              <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                <select
                  value={row.ingredient}
                  onChange={(e) => {
                    const selected = ingredients.find((i) => i._id === e.target.value);
                    const updated = [...recipeForm.ingredients];
                    updated[idx] = {
                      ...updated[idx],
                      ingredient: e.target.value,
                      unit: selected?.unit || 'kg',
                    };
                    setRecipeForm({ ...recipeForm, ingredients: updated });
                  }}
                  className="col-span-6 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                >
                  {ingredients.map((i) => (
                    <option key={i._id} value={i._id}>
                      {i.name} ({i.unit})
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={row.quantityRequired}
                  onChange={(e) => {
                    const updated = [...recipeForm.ingredients];
                    updated[idx].quantityRequired = Number(e.target.value);
                    setRecipeForm({ ...recipeForm, ingredients: updated });
                  }}
                  className="col-span-4 rounded-lg border border-slate-200 px-2 py-2 text-xs"
                />
                <span className="col-span-2 text-xs font-semibold text-slate-500">{row.unit}</span>
              </div>
            ))}
            <button
              type="button"
              onClick={() =>
                setRecipeForm({
                  ...recipeForm,
                  ingredients: [
                    ...recipeForm.ingredients,
                    {
                      ingredient: ingredients[0]?._id || '',
                      quantityRequired: 0.1,
                      unit: ingredients[0]?.unit || 'kg',
                    },
                  ],
                })
              }
              className="text-xs font-bold text-orange-600 hover:underline"
            >
              + Add Another Ingredient
            </button>
          </div>

          <input
            type="text"
            placeholder="Recipe notes..."
            value={recipeForm.notes}
            onChange={(e) => setRecipeForm({ ...recipeForm, notes: e.target.value })}
            className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRecipeModal(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-orange-500 px-5 py-2 text-sm font-bold text-white"
            >
              Save Recipe
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

