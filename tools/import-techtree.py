"""Import TechTree metadata, see docs/sources/techtree.md and docs/licenses/TechTree-MIT.txt."""

import argparse
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
import re
from urllib.parse import urlsplit
from urllib.request import urlopen

REVISION = "60dd15ddfe4718fbb50189b3c96c987f64f7a601"
REPOSITORY = "yodakohl/techtree"
HASHES = {
    "data/ancient.json": "878bc84ec1f48948f590e5a172c46a212cc0503d312b695ab55496cb8a3c31d1",
    "data/classical.json": "115c4204eb14e3f168bb96afc33e51aa1a8af1a983f7f545796a24d6aa835b82",
    "data/medieval.json": "1525db3a663cb1f104ca50bac53479d95728fcf92cb85b7f5bef3dcdc76317ee",
    "data/renaissance.json": "cd726b99055204ecedf0a816f4466d959ab91f803d83536460e8bf4eaa1bf9a4",
    "data/industrial.json": "aa079dc53b92f8d9257efba963035737594290965171b64b227b160f355b6324",
    "data/modern.json": "ec47ea963eaee09c09529387c1583b3488d4174638b4f390edb8bdbcda854d87",
    "data/future.json": "8446eec1f75a15552a80ace76dc32928390f3415b3f07f44b5c2fceb2b9baa18",
    "LICENSE": "2eb53a02c445c7ead07c6837b16a68bd93df0e12b2af7fba9a0bf9fe68408cb9",
}
BASE = Path(__file__).resolve().parents[1]
DEST = BASE / "content/open/techtree.json"
LICENSE = BASE / "docs/licenses/TechTree-MIT.txt"

EXCLUDE = {
    "ai_closed_loop_drug_discovery",
    "antibiotic_susceptibility_testing",
    "bacteriology_kochs_postulates",
    "ballista_onager",
    "ballistic_missiles_icbm",
    "ballistics_early",
    "base_editing",
    "bioengineered_carbon_sinks",
    "biopharmaceutical_manufacturing",
    "breech_loading_firearms",
    "cannons",
    "cas12_cas13_editing_platforms",
    "cas9_programmable_nuclease",
    "casgevy_exa_cel",
    "cell_culture",
    "cellular_agriculture_bioreactors",
    "clinical_prime_editing",
    "crispr_adaptive_immunity",
    "crispr_delivery_aav_lnp_rnp",
    "crispr_gene_editing",
    "crispr_off_target_profiling",
    "crispri_crispra",
    "direct_energy_weapons",
    "dna_repair_nhej_hdr",
    "dna_synthesis_oligonucleotides",
    "dynamite",
    "early_firearms",
    "epigenetic_engineering_rejuvenation",
    "ex_vivo_crispr_cell_therapy",
    "gene_therapy_vectors",
    "genetic_engineering",
    "genomic_epidemiology",
    "gunpowder",
    "in_vivo_crispr_therapeutics",
    "industrial_ballistics_laboratories",
    "machine_gun",
    "mrna_vaccine_platforms",
    "naval_artillery_broadside_cannons",
    "naval_gunnery_tables",
    "nitroglycerin_synthesis",
    "nuclear_weapons",
    "pam_recognition_constraint",
    "pam_specificity_engineering",
    "pcr_diagnostics",
    "pcr_polymerase_chain_reaction",
    "pooled_crispr_screens",
    "prime_editing",
    "protein_engineering",
    "recombinant_dna_genetic_engineering",
    "recombinant_protein_drugs",
    "rifling_firearms",
    "rna_interference",
    "siege_engineering",
    "siege_towers_battering_rams",
    "single_guide_rna_design",
    "synthetic_biology",
    "synthetic_lifeforms_designer_organisms",
    "systems_biology",
    "talens",
    "tissue_targeted_editor_delivery",
    "torpedoes_self_propelled_naval_weapon",
    "trebuchet_counterweight_siege_engine",
    "vaccine_development_modern",
    "viral_vectors",
    "vulnerability_scanners",
    "weather_weaponization",
    "zinc_finger_nucleases",
}

# The restricted subset keeps catalogue labels only. Do not follow edges, sources
# or item-level links. IDs and labels correspond to the frozen source snapshot.
CATALOGUE = [
    ("tt-catalog-001", "医学与生物", "人工智能与药物研究", "AI in Drug Research"),
    ("tt-catalog-002", "医学与生物", "抗菌药物与临床检验", "Antibiotics and Clinical Testing"),
    ("tt-catalog-003", "医学与生物", "科赫与细菌学史", "Koch and the History of Bacteriology"),
    ("tt-catalog-004", "安全与防务", "古典时代的抛射器械", "Classical Artillery"),
    ("tt-catalog-005", "安全与防务", "洲际导弹发展史", "History of Intercontinental Missiles"),
    ("tt-catalog-006", "科学与数学", "早期弹道学", "Early Ballistics"),
    ("tt-catalog-007", "医学与生物", "碱基编辑史", "History of Base Editing"),
    ("tt-catalog-008", "科学与数学", "生物碳汇", "Biological Carbon Sinks"),
    ("tt-catalog-009", "医学与生物", "生物制药产业", "Biopharmaceutical Industry"),
    ("tt-catalog-010", "安全与防务", "后装式枪械史", "Breech-Loading Firearms"),
    ("tt-catalog-011", "安全与防务", "火炮史", "History of Cannons"),
    ("tt-catalog-012", "医学与生物", "新一代基因编辑平台", "Emerging Genome Editing Platforms"),
    ("tt-catalog-013", "医学与生物", "Cas9 研究史", "History of Cas9 Research"),
    ("tt-catalog-014", "医学与生物", "卡斯格维与基因医学", "Casgevy and Genetic Medicine"),
    ("tt-catalog-015", "医学与生物", "细胞培养史", "History of Cell Culture"),
    ("tt-catalog-016", "农业与食品", "细胞农业", "Cellular Agriculture"),
    ("tt-catalog-017", "医学与生物", "精准基因医学的前景", "Prospects for Precision Genetic Medicine"),
    ("tt-catalog-018", "医学与生物", "微生物免疫研究史", "History of Microbial Immunity Research"),
    ("tt-catalog-019", "医学与生物", "基因医学递送研究", "Delivery Research in Genetic Medicine"),
    ("tt-catalog-020", "医学与生物", "CRISPR 基因编辑史", "History of CRISPR Gene Editing"),
    ("tt-catalog-021", "医学与生物", "基因编辑的精确性", "Genome Editing Precision"),
    ("tt-catalog-022", "医学与生物", "基因调控技术史", "Gene Regulation Technologies"),
    ("tt-catalog-023", "安全与防务", "定向能防务研究", "Directed Energy in Defense"),
    ("tt-catalog-024", "医学与生物", "DNA 修复研究史", "History of DNA Repair"),
    ("tt-catalog-025", "医学与生物", "DNA 合成研究史", "History of DNA Synthesis"),
    ("tt-catalog-026", "安全与防务", "工业炸药史", "History of Industrial Explosives"),
    ("tt-catalog-027", "安全与防务", "早期火器", "Early Firearms"),
    ("tt-catalog-028", "医学与生物", "表观遗传学与衰老", "Epigenetics and Aging"),
    ("tt-catalog-029", "医学与生物", "细胞治疗研究史", "History of Cell Therapy"),
    ("tt-catalog-030", "医学与生物", "基因治疗载体研究史", "History of Gene Therapy Vectors"),
    ("tt-catalog-031", "医学与生物", "遗传工程", "Genetic Engineering"),
    ("tt-catalog-032", "医学与生物", "基因组流行病学", "Genomic Epidemiology"),
    ("tt-catalog-033", "安全与防务", "火药史", "History of Gunpowder"),
    ("tt-catalog-034", "医学与生物", "基因疗法的前景", "Prospects for Gene Therapy"),
    ("tt-catalog-035", "安全与防务", "工业时代的弹道学研究", "Industrial Ballistics Research"),
    ("tt-catalog-036", "安全与防务", "机枪发展史", "History of Machine Guns"),
    ("tt-catalog-037", "医学与生物", "信使 RNA 疫苗史", "History of mRNA Vaccines"),
    ("tt-catalog-038", "安全与防务", "舰炮发展史", "Naval Artillery History"),
    ("tt-catalog-039", "安全与防务", "海军炮术史", "History of Naval Gunnery"),
    ("tt-catalog-040", "材料与制造", "硝化甘油的发现", "Discovery of Nitroglycerin"),
    ("tt-catalog-041", "安全与防务", "核武器史", "History of Nuclear Weapons"),
    ("tt-catalog-042", "医学与生物", "基因识别研究的局限", "Limits of Genetic Recognition"),
    ("tt-catalog-043", "医学与生物", "基因识别的选择性", "Genetic Recognition Specificity"),
    ("tt-catalog-044", "医学与生物", "分子诊断史", "History of Molecular Diagnostics"),
    ("tt-catalog-045", "医学与生物", "聚合酶链式反应史", "History of PCR"),
    ("tt-catalog-046", "医学与生物", "功能基因组学研究史", "History of Functional Genomics"),
    ("tt-catalog-047", "医学与生物", "先导编辑史", "History of Prime Editing"),
    ("tt-catalog-048", "医学与生物", "蛋白质工程", "Protein Engineering"),
    ("tt-catalog-049", "医学与生物", "重组 DNA 技术史", "History of Recombinant DNA"),
    ("tt-catalog-050", "医学与生物", "重组蛋白药物史", "History of Recombinant Protein Medicines"),
    ("tt-catalog-051", "安全与防务", "线膛枪械史", "History of Rifled Firearms"),
    ("tt-catalog-052", "医学与生物", "RNA 干扰的发现", "Discovery of RNA Interference"),
    ("tt-catalog-053", "安全与防务", "古典攻城工程史", "Classical Siege Engineering"),
    ("tt-catalog-054", "安全与防务", "古代攻城器械史", "Ancient Siege Equipment"),
    ("tt-catalog-055", "医学与生物", "向导 RNA 研究史", "History of Guide RNA"),
    ("tt-catalog-056", "医学与生物", "合成生物学", "Synthetic Biology"),
    ("tt-catalog-057", "医学与生物", "合成生命的设想", "Concepts of Synthetic Life"),
    ("tt-catalog-058", "医学与生物", "系统生物学", "Systems Biology"),
    ("tt-catalog-059", "医学与生物", "TALEN 技术史", "History of TALENs"),
    ("tt-catalog-060", "医学与生物", "组织特异性疗法的前景", "Prospects for Tissue-Specific Therapies"),
    ("tt-catalog-061", "安全与防务", "近代鱼雷发展史", "Modern Torpedo History"),
    ("tt-catalog-062", "安全与防务", "中世纪投石机", "Medieval Trebuchets"),
    ("tt-catalog-063", "医学与生物", "现代疫苗发展史", "Modern Vaccine History"),
    ("tt-catalog-064", "医学与生物", "病毒载体研究史", "History of Viral Vectors"),
    ("tt-catalog-065", "安全与防务", "软件漏洞管理史", "History of Software Vulnerability Management"),
    ("tt-catalog-066", "安全与防务", "气象干预与国际安全", "Weather Modification and International Security"),
    ("tt-catalog-067", "医学与生物", "锌指核酸酶研究史", "History of Zinc Finger Nucleases"),
]
LIMITED = dict(zip(sorted(EXCLUDE), CATALOGUE, strict=True))

ERAS = {
    "Ancient": "远古", "Classical": "古典", "Medieval": "中世纪",
    "Renaissance": "文艺复兴", "Industrial": "工业时代", "Modern": "现代",
    "Future": "未来",
}

# The source supplies one or more optional fields and a taxonomy but has no
# primary branch per record. Use the first field where available. The remaining
# titles are assigned explicitly by ID rather than guessed from substrings.
FIELDS = {
    "Agriculture & Food Systems": "农业与食品",
    "Artificial Intelligence & Machine Learning": "计算与人工智能",
    "Civil Engineering & Built Environment": "基础设施与城市",
    "Climate & Environmental Systems": "科学与数学",
    "Cybersecurity & Cryptography": "安全与防务",
    "Energy Systems & Grid": "能源与动力",
    "Finance & Markets": "金融与商业",
    "Materials Science & Manufacturing": "材料与制造",
    "Mechanical Engineering": "材料与制造",
    "Medical Imaging & Diagnostics": "医学与生物",
    "Pharmaceuticals & Drug Development": "医学与生物",
    "Robotics & Autonomous Systems": "计算与人工智能",
    "Semiconductors & Integrated Circuits": "计算与人工智能",
    "Spaceflight & Satellites": "太空与远景",
    "Telecommunications & Networking": "通信与媒体",
    "Transportation & Logistics": "交通与物流",
    "Water & Sanitation Systems": "基础设施与城市",
}
GROUPS = {
    "农业与食品": """
        advanced_hunting_gathering agribusiness agricultural_revolution_enclosures
        agriculture_advances_medieval animal_domestication animal_drawn_plows
        animal_powered_threshing animal_tracking_signs apis_mellifera_domestication_beekeeping
        bread_ovens canning_food_preservation cheese_and_yogurt_making composite_sickle_blades
        crop_landrace_selection crop_rotation_three_field crop_rotation_two_field
        distillation_for_alcoholic_spirits fermentation_basic fermented_dairy_products
        field_terracing fish_hook_barbs fish_weirs fish_weirs_and_traps fishing_nets_hooks
        fishing_spear_gigs food_pasteurization_heat_treatment food_preservation_drying_salting
        food_storage_pits foraging_and_botany granary_pest_control grinding_stones_querns
        haber_bosch_process_early heavy_draft_plowing heavy_plow_mouldboard
        hunting_gathering_basic industrial_canning_lines latifundia_large_scale_farming
        mars_closed_loop_agriculture net_sinker_weights olive_press_grape_press
        orchard_grafting pastoralism persistence_hunting plant_domestication
        public_grain_distribution salt_harvesting salted_trade_provisions
        selective_animal_breeding selective_seed_saving sickle_harvesting_tools
        smoked_food_preservation state_grain_reserves synthetic_food_bioreactors
        synthetic_meat_distribution terraced_hillside_farming threshing_and_winnowing trapping
        water_powered_oil_presses
    """,
    "材料与制造": """
        3d_printing_additive_manufacturing 3d_printing_advanced advanced_metallurgy_medieval
        advanced_recycling_sortation advanced_stone_tools advanced_textile_dyes_tyrian_purple
        aluminum_production_hall_heroult basic_rope_making basic_weaving_basketry
        bell_foundry_workshops bellows bessemer_process bessemer_steel_conversion blast_furnace
        blown_glass bone_awls_needles bone_needles_tailoring bronze_casting_molds
        casting_and_molding chemical_assay_laboratories chemical_dyes_synthetic
        chemical_process_control circular_materials_economy clay_gathering_and_preparation
        coal_tar_distillation copper_alloy_edge_tools copper_rivets_fasteners
        copper_wiring_production crane_lifting_devices drop_spindles dyed_textiles
        electric_arc_welding electrolyzer_manufacturing electroplating
        electroplating_industrial experimental_mining_assays forging_and_smithing fulling_mills
        generative_design_ecosystems glass_blowing_workshops glass_lenses_early
        glass_mirror_backing glass_window_panes gold_and_silver_working
        gray_goo_scenario_containment hide_glue_production hide_processing hide_tent_frames
        household_textile_production industrial_glass_production_float_glass
        industrial_quality_control industrial_revolution iron_production lead_working
        leather_tanning leather_working lens_grinding_workshops loom loom_weights
        matter_replication_star_trek_style mechanized_laundry metal_casting_molds
        metallurgical_slag_reuse micro_electromechanical_systems_mems mining
        molecular_assemblers_practical molecular_assemblers_universal_construction
        mortar_and_pestle natural_adhesives natural_dyes oil_based_inks open_hearth_furnace
        pneumatic_tire_mass_production pottery_storage_amphorae
        programmable_matter_infrastructure prospecting putting_out_textile_system
        quantum_materials_foundries radiation_shielding_materials riveting_technology saw_mill
        self_replicating_systems sewing_machine sewing_machine_factories smelting_basic
        soap_making_basic standardized_typefounding steam_shovel_excavators synthetic_dyes
        synthetic_materials_advanced technical_drawing_standards terra_sigillata_pottery
        textile_dye_guilds textiles_weaving tin_working utility_fog_programmable_matter
        volcanic_ash_utilization vulcanized_rubber water_powered_blast_furnaces
        water_powered_paper_pulping water_powered_trip_hammers_forges watermill_sawmills
        woodworking_basic
    """,
    "能源与动力": """
        adaptive_climate_grids air_conditioning central_station_power charcoal_pit_kilns
        charcoal_production coal_mining compact_fusion_reactors deep_drilling_technology
        electric_arc_lighting electric_fans electric_power_meters electrical_appliances_early
        electrical_lighting_systems electrical_substations fusion_industrial_heat
        fusion_powered_industrial_clusters glass_lamp_chimneys household_electric_refrigerators
        hypocaust_underfloor_heating industrial_gas_production industrial_refrigeration
        light_bulb liquid_fuel_propellants oil_drilling oil_lamps oil_wick_lamps
        petroleum_refining_fractional_distillation pneumatic_tools_compressed_air_power
        public_bath_heating refrigeration self_healing_microgrids self_healing_power_grids
        smart_grid_controls space_based_solar_power space_based_solar_power_orbital_arrays
        tidal_mills watermills wicked_oil_lamps wireless_power_transmission_long_range
        zero_point_energy_research_vacuum_energy
    """,
    "交通与物流": """
        advanced_shipbuilding_bireme_trireme ai_mediated_supply_negotiation
        amphora_shipping_standards animal_pack_saddles arsenal_standardized_ship_parts
        automobile_mass_production automobile_prototype autonomous_space_traffic_control
        autonomous_supply_chains barcodes_inventory_systems basic_boat_propulsion bicycle
        bicycle_safety_design chariot cold_storage_warehouses columbian_exchange compass
        dirigibles_zeppelins double_hulled_ship_designs
        drone_logistics_autonomous_delivery_networks dry_compass_navigation dugout_paddles
        early_boats early_navigation electric_railway_signaling electric_traction_motors
        electric_tramways exploration_global flight_powered
        fully_autonomous_transportation_networks_level_5 galleon_ship_design
        guidance_systems_early harbor_lighthouses helicopters_vertical_takeoff_landing_vtol
        horse_collar horse_shoes horseback_riding itineraries_route_guides lateen_sail_caravel
        lighthouse_networks lighthouses logistics_supply_lines marine_chronometer_prototypes
        marine_compass_routes maritime_pilot_books maritime_pilotage merchant_convoy_systems
        merchant_marine_registry military_road_waystations motorized_logistics
        nailed_horseshoes naval_convoy_systems naval_logbooks navigation pack_animal_transport
        pilgrimage_route_services portolan_charts_maritime_navigation
        powered_flight_wright_flyer quantum_sensor_navigation railway_air_brakes
        railway_dining_cars railway_refrigerator_cars railway_signal_interlocking reed_boats
        rfid_cold_chain_monitoring ride_hailing_platforms sail_rigging_knots sailing
        satellite_navigation_receivers sawmill_lumber_networks ship_compass_binnacles
        ship_rudders_sternpost smartphone_gps_navigation standard_time_zones
        steamship_refrigerated_cargo steel_ships stirrups submarine_technology_advanced
        supersonic_transport traffic_signal_systems warehouse_barcode_automation
        warehouse_management_systems_early whole_earth_supply_chain_simulation
        wooden_dugout_canoe_refinement yokes_and_harnesses
    """,
    "计算与人工智能": """
        abacus ai_personal_memory_systems ai_value_alignment_problem
        algorithms_computation_theory artificial_general_intelligence
        artificial_superintelligence_asi big_data_analytics_computational_statistics
        build_automation_tools cloud_computing_distributed_systems cloud_data_warehouses
        compiler_toolchains computer_graphics_3d computers_early container_orchestration
        containerized_microservices continuous_integration data_centers_early data_compression
        data_storage_petascale_exascale database_management_systems databases_relational_dbms
        digital_immortality digital_twin_infrastructure digital_twins edge_computing
        electronics encrypted_ai_clouds federated_learning
        game_consoles_dedicated_gaming_hardware game_engine_toolchains
        graphical_user_interface_gui graphical_user_interfaces haptics_advanced
        hard_disk_drives_magnetic_storage linguistics_computational magnetic_tape_data_storage
        mechanical_calculators_early mind_uploading mobile_operating_systems_smartphone_os
        nanobot_swarms_construction_environmental_remediation neural_organoid_computing
        neuromorphic_computing object_oriented_programming open_source_software
        operating_systems_os_computer_management oracle_ai personal_computers
        privacy_preserving_ai quantum_cloud_computing quantum_computing
        relational_data_warehousing relational_query_languages_sql search_engines
        self_improving_ai self_organization_algorithms
        sensor_fusion_advanced_multi_modal_perception
        sentience_engineering_artificial_consciousness_creation serverless_cloud_functions
        slide_rule smartphone_app_stores software_engineering supercomputing
        synthetic_data_factories touchscreen_interfaces vacuum_tubes_electron_control
        version_control_systems virtual_reality virtualization_early_vm_tech
    """,
    "通信与媒体": """
        amateur_radio_communities book_binding_codex_production bookbinding_workshops
        castle_signal_beacons cathode_ray_tube_crt_displays chemical_recipe_books
        civic_record_offices codex_early_book_form color_printing_woodblock_intaglio
        court_transcript_scribes digital_video_streaming_platforms early_symbolic_communication
        encyclopedic_compendiums_knowledge_organization engraved_scientific_plates
        global_consciousness_network hypertext_systems industrial_parts_catalogs
        legal_deposit_archives libraries libraries_and_archives library_catalogs
        liquid_crystal_displays_lcd_screens mass_media mass_media_newspapers
        merchant_courier_networks military_signal_flags monastic_scriptoria
        movable_metal_type_casting natural_language_processing_advanced newspaper_periodicals
        oral_tradition_storytelling paper_making paper_making_papyrus_parchment paper_mills
        peer_review_correspondence photographic_halftone_printing photography
        planetary_archive_vaults postal_relay_systems precision_map_engraving
        printed_map_atlases printed_scientific_errata printed_standardized_textbooks
        printing_press printing_press_movable_type proto_writing public_archives
        public_libraries_scroll_collections public_library_reading_rooms public_museum_catalogs
        public_newspaper_advertising public_notice_boards public_science_lectures
        quantum_communications radio_broadcasting real_time_universal_translation_devices
        scholastic_indexing_systems scientific_correspondence_networks
        scientific_illustration_printing scientific_instrument_catalogs scientific_journals
        signal_processing_advanced_real_time social_media social_media_content_moderation
        streaming_music_platforms telegraph_news_tickers telephone_directory_services
        telephone_switchboards television transoceanic_news_agencies typewriter
        typewritten_office_workflows university_libraries watermark_paper_authentication
        wax_tablets writing
    """,
    "医学与生物": """
        advanced_nanomedicine aging_research_senolytics ai_clinical_care_networks
        ai_personal_health_twins anatomical_illustration anatomical_specimen_collections
        anatomical_studies_vesalius_detailed anatomy_early_studies anesthetics apothecary_shops
        aseptic_surgery battlefield_wound_care bio_digital_convergence_seamless_integration
        bio_enhancements_genetic_cybernetic_augmentation biochemistry biofoundries_autonomous
        biological_immortality biology bioprinted_transplant_organs blood_circulation_harvey
        blood_typing brain_computer_interface brain_computer_interface_non_invasive_eeg_fnirs
        brain_mapping charitable_hospital_networks clinical_blood_banking
        clinical_observation_diagnosis comparative_anatomy_collections
        computational_genomics_platforms connectomics consciousness_studies_advanced
        continuous_glucose_monitors cryonics dialysis_machines
        direct_neural_simulation_whole_brain_emulation_detailed dna_structure
        drug_delivery_systems_targeted early_medicine early_veterinary_medicine
        electrocardiography_early endoscopy_video_systems experimental_controls
        eyeglass_prescription_practices gene_therapy_early genetics_mendel germ_theory
        herbal_medicine_preparation herbalism hospital_patient_wards hospitals_early
        human_anatomy_physiology human_genome_project_dna_mapping
        human_hibernation_suspended_animation humoral_theory iatrochemistry_paracelsus
        immunology_advanced in_vitro_adme_toxicology in_vitro_fertilization
        laboratory_diagnostic_medicine laparoscopic_surgery longevity_escape_velocity_lev
        medical_case_notes medical_case_records medical_ethics medical_linear_accelerators
        medical_triage_practices medicine_clinical memory_editing_therapeutic
        microbiology_early_observations military_field_medicine military_veterinary_corps
        monastic_infirmaries neural_lace neuroscience organ_transplantation
        pacemakers_implantable personalized_medicine pharmacology_advanced plague_pesthouses
        precision_psychiatry primitive_surgery_trepanation protein_sequencing
        psychoanalysis_freudian_theory public_anatomy_theaters public_health_laboratories
        public_health_statistics public_health_systems public_hospitals_infirmaries
        quantum_biological_imaging quarantine_lazarettos quarantine_public_health_measures
        radiology_departments remote_patient_monitoring single_cell_sequencing
        spectacles_eyeglasses state_medical_supply_stores stem_cell_research
        surgical_advances_pare surgical_instrument_sets synthetic_organs_bio_printing
        telemedicine_video_consults theory_of_contagion_fracastoro theory_of_evolution_darwin
        thought_control_interfaces_direct_neural_command university_medical_faculties
        university_medical_studies urban_sanitary_surveys vaccination vaccination_campaigns
    """,
    "科学与数学": """
        advanced_chemistry aerodynamics_subsonic alchemy algebra_basic analytic_geometry
        antimatter_production_containment astrolabe_early astrolabe_quadrant astronomy
        atmospheric_carbon_capture_large_scale atomic_clocks
        atomic_force_microscopy_manipulation atomic_theory_daltonian autonomous_lab_platforms
        autonomous_ocean_restoration autonomous_science_labs ballistics_and_kinematics_galileo
        barometer basic_arithmetic basic_cartography basic_chemistry
        basic_chemistry_early_forms basic_geometry_and_surveying botanical_gardens_herbaria
        botanical_gardens_systematic_collection botanical_herbarium_sheets
        calculus_formalization calendars cartography cartography_mercator_projection catalysis
        chaos_theory_complex_systems cloud_seeding_advanced compound_microscope cryogenics
        cryogenics_advanced decimal_fractions digital_physics_simulated_reality_research
        distillation_advanced drone_aerial_mapping early_alchemy_material_science
        early_astronomy_observation early_optics early_scientific_conferences
        earth_system_models electrochemical_industry electromagnetism_early_discoveries
        electromagnetism_maxwell electron_discovery electron_microscope
        electron_microscopy_advanced estate_survey_maps
        exotic_matter_physics_negative_mass_energy experimental_botany_gardens
        fluid_mechanics_early force_fields_containment_deflection formal_logic_syllogism
        game_theory_advanced geocentric_model_ptolemaic geology geometry
        global_weather_control_climate_stabilization hydraulics
        industrial_laboratories_standard_testing industrial_research_laboratories
        instrument_calibration_standards isotope_separation laser_scanners lasers logarithms
        logarithms_calculus_early map_projection_science masers_early mathematics
        measuring_rods_and_lines microfluidics micrometers_precision_measurement microscope
        navigational_astronomy operations_research optical_workshops particle_accelerators
        planetary_climate_control_systems planetary_scale_sensor_webs planetary_sensor_meshes
        plasma_physics pocket_watch portable_scales probability_statistics_inference
        probability_theory psychology psychology_experimental quantum_physics
        quantum_sensors_high_precision_measurement radioactivity_discovery
        relativity_special_general scientific_method scientific_peer_review_practices
        scientific_societies silver_nitrate_chemistry statistical_life_tables
        statistics_advanced_data_analysis superconductors_early surveyed_cadastral_maps
        surveyed_land_parcels surveyed_road_maps surveying_theodolite_early_precision
        synthetic_ammonia_research synthetic_ecosystem_restoration tally_marks telescope
        triangulation_surveying trigonometry vacuum_technology_early weather_control_regional
        x_ray_crystallography
    """,
    "社会与治理": """
        ai_assisted_global_governance_systems ai_governance_ethics_frameworks_robust
        ai_native_government_services ai_personal_tutoring_companions
        ai_treaty_verification_systems anthropology_cultural apprenticeship_systems
        boundary_markers_land_tenure bureaucracy cadastral_tax_maps census chieftainship
        citizenship_as_legal_concept city_states civic_contract_registries civic_fire_brigades
        civic_open_data_portals civil_service_examinations_early civilizational_risk_dashboards
        codified_law computational_social_science_predictive_modeling consumerism contract_law
        counter_reformation craft_guild_apprenticeship_contracts craft_quality_marks
        customary_law decentralized_autonomous_organizations_daos democracy_republicanism
        demography division_of_labor early_copyright_printing_privileges
        early_notarial_practice early_patent_systems feminism_first_wave_suffrage feudalism
        field_boundary_survey_stones global_climate_control_treaties globalization
        guild_apprentice_contracts guild_certification_seals industrial_safety_codes
        industrial_safety_regulation industrial_time_clocks international_cooperation_treaties
        international_law_early_grotius kinship_systems labor_specialization
        labor_unions_collective_bargaining legal_commentary_glossators
        legal_personhood_institutions legal_systems_common_civil legal_systems_early
        liberalism_classical longitude_prize_systems manorialism maritime_law_codes
        market_town_charters marxism_communism merchant_arbitration_boards merchant_courts
        municipal_charters nationalism_modern notarial_records parliaments_estates_general
        patent_model_collections patent_specification_drawings patent_systems
        personal_ai_tutors personalized_education_lifelong_learning_platforms_ai
        political_philosophy_machiavelli political_science_advanced_governance_models
        predictive_justice_systems printed_patent_specifications property_concepts
        psychohistory_predictive_social_dynamics_asimovian public_education_systems roman_law
        scientific_management scientific_management_taylorism
        scientific_management_time_studies scribe_schools
        sentient_ai_rights_philosophy_legal_status serfdom slavery_chattel
        social_stratification socialism_early_theories
        sociology_classical_theories_durkheim_weber sociology_early sovereignty_theory_bodin
        standard_legal_forms state_grain_price_controls surveying_cadastral_states
        tax_seal_impressions technical_patent_examination the_reformation
        town_wall_maintenance_taxes tribalism universities universities_research_curricula
        university_degrees university_examination_systems urban_food_market_regulation
    """,
    "金融与商业": """
        advertising_mass_media_early ai_governed_power_markets api_economy
        autonomous_labor_platforms barcodes bills_of_exchange_clearing border_customs_posts
        bridge_toll_booths capitalism_industrial charterparty_shipping_contracts
        closed_carbon_economy coin_die_engraving coin_mint_assay_offices
        commercial_auction_houses consumer_installment_credit customer_relationship_management
        department_stores_mass_retail digital_advertising_exchanges e-commerce
        economics_behavioral enterprise_resource_planning guild_halls_trade_centers guilds
        harbor_customs_houses insurance_brokerage_offices insurance_claims_adjustment
        joint_stock_insurance_pools mail_order_catalog_retail market_price_bulletins
        mercantilism_economic_theory merchant_accounting_ledgers merchant_accounting_manuals
        merchant_risk_pooling modern_economics_keynesian municipal_debt_bonds
        newspaper_advertising obsidian_blade_trade occupational_accident_insurance paper_money
        plantation_economy port_customs_ledgers post_labor_economics_and_governance
        post_scarcity_economics post_scarcity_resource_allocation printed_financial_price_lists
        public_granary_accounting public_lottery_finance standard_weights_market_inspection
        town_market_squares trade_guilds_collegia trade_leagues trade_routes triangular_trade
        universal_basic_income_ubi_research wool_staple_markets
    """,
    "基础设施与城市": """
        active_support_structures anatomical_theater_design autonomous_arcologies
        bridge_arch_inspection clay_pipe_drainage early_fortifications electric_street_lighting
        engineering fired_bricks_early_kilns fusion_desalination_water_systems
        harbor_engineering_breakwaters insulae_apartment_blocks kiln_fired_roof_tiles
        lime_mortar_engineering lime_plaster mud_brick_sun_dried municipal_gas_lighting
        ocean_colonization_underwater_habitats_seasteading opera_house_infrastructure
        port_crane_harbor_works public_baths_thermae public_theater_infrastructure
        self_healing_infrastructure shipyard_drydocks simple_windbreak_shelters
        steam_fire_engines stone_paved_courtyards timber_framing urban_waste_collection
        village_settlements water_screw_archimedes wattle_and_daub wind_driven_drainage
    """,
    "安全与防务": """
        archery armored_cavalry_stirrups arquebus artillery_fortification_schools atlatl
        atlatl_spear_throwers autonomous_biosecurity_sentinels
        autonomous_disaster_response_swarms cartridge_ammunition castle_garrison_logistics
        chain_mail_armor chainmail_armor_smithing combined_arms_tactics composite_tools
        concentric_castles crossbow defensive_watchtowers digital_identity_federation
        fortified_camps_marching_camps fortified_town_planning fortified_water_gates
        fortress_water_cisterns gastraphetes_belly_bow heavy_cavalry homomorphic_encryption
        legionary_tactics_maniple_cohort longbow machicolations
        meme_engineering_cognitive_security military_depot_records military_engineer_corps
        military_engineering_corps military_map_rooms military_staff_colleges
        military_waystations municipal_fire_watch musketry_formations muskets_flintlock
        organized_military_formations organized_warfare pike_and_shot_formations plate_armor
        quantum_encryption radar_radio_detection_and_ranging sling sling_projectiles
        smokeless_powder software_supply_chain_security star_fort_trace_italienne
        state_armories submarines_early_military_naval torsion_springs town_watch_and_policing
        urban_night_watch
    """,
    "太空与远景": """
        advanced_optics_space_based antimatter_rockets asteroid_habitat_caverns
        asteroid_industrial_ecosystems asteroid_mining autonomous_asteroid_mining_swarms
        autonomous_orbital_shipyards closed_loop_life_support
        closed_loop_life_support_early_forms
        cybernetic_immortality_consciousness_transfer_to_machines deep_space_habitat_governance
        dyson_sphere_swarm ecopoiesis_biosphere_creation exoplanet_atmospheric_analysis
        exotic_propulsion_warp_drives_wormholes fusion_rockets heliocentrism_copernicus
        in_situ_space_pharmaceuticals intergalactic_travel interplanetary_probes
        interplanetary_supply_chains interstellar_probe_swarms interstellar_travel
        kardashev_scale_civilizational_advancement lunar_mass_driver_exports
        lunar_oxygen_extraction lunar_resource_utilization mars_surface_habitats
        mass_drivers_space_launch observatory_instrument_programs observatory_star_catalogs
        offworld_biomanufacturing orbital_debris_recycling orbital_greenhouses
        orbital_habitat_cities orbital_manufacturing orbital_propellant_depots orbital_rings
        planetary_defense_networks planetary_motion_kepler planetary_science_advanced
        satellite_remote_sensing satellite_weather_forecasting self_replicating_space_industry
        space_colonization space_elevators space_resource_refineries
        space_shuttle_reusable_spacecraft starlifting terraforming von_neumann_probes
        weather_satellites
    """,
    "艺术与文化": """
        ai_cultural_memory_archives ancestor_worship art art_conservation_workshops
        celestial_mythology_constellations chivalry cinematography_motion_pictures
        circus_chariot_racing classical_historiography_herodotus_thucydides classical_sculpture
        commedia_dell_arte digital_archaeology digital_music_distribution
        early_musical_instruments_flutes_drums epicureanism fine_arts_medieval fresco_painting
        glass_mosaic_tesserae heraldry history humanism illuminated_manuscripts_scribal_art
        industrial_cinema_distribution industrial_design_profession
        linear_perspective_vanishing_point madrigals_polyphonic_music
        manuscript_music_workshops mechanical_theater_machinery metaverse_deep_immersion
        monasticism_and_scriptoria mosaic_art musical_notation_polyphony
        mythology_and_cosmology neural_art_bci_creativity ochre_pigment_processing oil_painting
        perspective_in_art philosophy phonograph pilgrim_badge_casting printed_music_notation
        printed_music_publishing printed_theater_scripts public_art_academies
        public_art_museums recorded_music_industry rhetoric ritual_burial_practices
        scholasticism sfumato_chiaroscuro_techniques shamanism_animism shell_bead_drilling
        stained_glass_window_artistry stoicism synthetic_culture_generation techno_gaianism
        theater theater_stage_machinery theater_ticket_sales theater_ticketing_systems
        transhumanist_philosophy vernacular_literature_prose_poetry
        vernacular_literature_troubadours virtual_afterlife_simulations_digital_legacies
    """,
}
GROUP_BY_ID = {key: group for group, keys in GROUPS.items() for key in keys.split()}


def fetch(name, directory):
    if directory:
        raw = (directory / name).read_bytes()
    else:
        url = f"https://raw.githubusercontent.com/{REPOSITORY}/{REVISION}/{name}"
        with urlopen(url, timeout=40) as response:
            raw = response.read(3_000_000)
    if sha256(raw).hexdigest() != HASHES[name]:
        raise ValueError(f"Unexpected bytes for {name} at {REVISION}")
    return name, raw


def headline_source(item):
    # Never promote a bibliography entry for an edge to evidence for a node.
    for entry in item["sources"]:
        url = entry.get("url", "")
        if "node" not in entry["supports"] or not re.fullmatch(r"https://[^\s\\]+", url):
            continue
        parsed = urlsplit(url)
        if parsed.hostname and "." in parsed.hostname and not parsed.username and not parsed.password:
            return url
    return None


def chronology(item):
    year = item["firstKnownDate"]
    date = f"公元前{-year}年" if year < 0 else f"{year}年"
    precision = item["datePrecision"]
    forecast = item["era"] == "Future" or item.get("maturity") == "forecast"
    status = "future" if forecast else "current" if item.get("maturity") == "emerging" else "history"
    if forecast:
        if item["era"] != "Future":
            # One modern entry has an early historical reference and a forecast maturity.
            return {"status": status, "dateLabel": f"{date}（上游参考年，技术前景待验证）"}
        return {"status": status, "dateLabel": f"{date}（上游预测）"}
    if precision == "unknown":
        return {"status": status, "dateLabel": "年代未知"}
    if precision not in ("exact", "year"):
        granularity = {"millennium": "千年", "century": "世纪", "decade": "十年"}[precision]
        date = f"约{date}（{granularity}尺度）"
    if item.get("dateUncertainty"):
        return {"status": status, "dateLabel": date + "（定年存疑）"}
    return {"status": status, "dateLabel": date, "year": year}


def convert(items):
    repository = f"https://github.com/{REPOSITORY}"
    ids = {item["id"]: "tt-" + item["id"].replace("_", "-") for item in items}
    if len(items) != len(ids) or len(items) != len(set(ids.values())):
        raise ValueError("Duplicate identifier")
    unclassified = {item["id"] for item in items if not item.get("fields")} - EXCLUDE
    if not EXCLUDE <= ids.keys() or GROUP_BY_ID.keys() != unclassified:
        raise ValueError("Review catalogue exclusions and editorial groups")
    if sum(len(group.split()) for group in GROUPS.values()) != len(unclassified):
        raise ValueError("An item appears in more than one group")

    records, links, breakdown = [], [], Counter()
    for item in items:
        raw = item["id"]
        dates = chronology(item)
        if raw in LIMITED:
            key, category, title, english = LIMITED[raw]
            records.append({
                "id": key, "title": title, "en": english, "category": category, **dates,
                "url": f"{repository}/tree/{REVISION}", "catalogueOnly": True,
            })
            continue
        key = ids[raw]
        if not re.fullmatch(r"tt-[a-z0-9]+(?:-[a-z0-9]+)*", key):
            raise ValueError(f"Unexpected ID {key}")
        fields = item.get("fields", [])
        category = FIELDS[fields[0]] if fields else GROUP_BY_ID[raw]
        record = {
            "id": key, "title": item["name"], "category": category, **dates,
            "url": f"{repository}/blob/{REVISION}/tech/{raw}.html#L29",
            "tags": [ERAS[item["era"]], *fields],
        }
        if dates["status"] != "future" and item["reviewStatus"] == "source_checked":
            citation = headline_source(item)
            if citation:
                record["citation"] = citation
        records.append(record)
        for edge in item["dependencyEdges"]:
            parent = edge["prerequisite"]
            if parent in LIMITED:
                continue
            kind = edge["type"]
            if kind not in {"required", "enabling", "accelerates", "historical_predecessor",
                            "common_dependency", "commercial_or_scaling_dependency", "speculative"}:
                raise ValueError(f"Unknown edge type {kind}")
            breakdown[kind] += 1
            links.append((key, ids[parent], "requires" if kind == "required" else "related"))
    if len(records) != len({r["id"] for r in records}):
        raise ValueError("Catalogue identifier collision")
    pairs = {tuple(sorted((a, b))) for a, b, _ in links if a != b}
    if len(pairs) != len(links):
        raise ValueError("Self-link or duplicate pair")
    print(f"{len(records)} records, {sum('citation' in r for r in records)} citations, {len(links)} links")
    print(dict(breakdown))
    return sorted(records, key=lambda r: r["id"]), sorted(links)


def lines(values):
    return ",\n".join(json.dumps(v, ensure_ascii=False, separators=(",", ":")) for v in values)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--source-dir", type=Path, help="Unmodified TechTree checkout at pinned revision")
    parser.add_argument("--check", action="store_true", help="Check data and licence without writing")
    args = parser.parse_args()
    with ThreadPoolExecutor(max_workers=4) as pool:
        files = dict(pool.map(lambda name: fetch(name, args.source_dir), HASHES))
    items = [r for name, raw in files.items() if name.startswith("data/") for r in json.loads(raw)]
    records, links = convert(items)
    result = '{"records":[\n' + lines(records) + '\n],"links":[\n' + lines(links) + '\n]}\n'
    for path, content in [(LICENSE, files["LICENSE"]), (DEST, result.encode("utf-8"))]:
        if args.check:
            if not path.exists() or path.read_bytes().replace(b"\r\n", b"\n") != content:
                raise SystemExit(f"{path.name} is missing or stale")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(content)


if __name__ == "__main__":
    main()
