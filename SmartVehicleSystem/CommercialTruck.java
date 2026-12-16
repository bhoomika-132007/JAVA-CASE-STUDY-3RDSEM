public class CommercialTruck extends Vehicle {
    private double cargoCapacityTons;

    public CommercialTruck(String id, String model, String driver, String status, int fuelLevel, int mileage, double cargoCapacityTons) {
        super(id, model, driver, status, fuelLevel, mileage);
        this.cargoCapacityTons = cargoCapacityTons;
    }

    @Override
    public String getType() {
        return "Commercial Truck";
    }

    @Override
    public double calculateMaintenanceCost() {
        // Heavy-duty diesel inspection + cargo axle wear calculation
        return 350.0 + (getMileage() * 0.04) + (cargoCapacityTons * 18.5);
    }
}